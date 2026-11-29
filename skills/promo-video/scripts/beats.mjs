#!/usr/bin/env node
// Beat grid for a music track: tempo, beat times, the drop and the bar lines.
// Node built-ins only. ffmpeg decodes the audio to raw PCM; everything else is done here.
//
//   node beats.mjs <audio> [--fps 30] [--beats-per-bar 4] [--out grid.json]
//   node beats.mjs compare <a.json> <b.json> [--tolerance 0.05]
//
// The method follows librosa's beat_track (Ellis 2007, "Beat tracking by dynamic programming"):
// an onset envelope from the positive change of a log mel spectrogram, a tempo from its
// autocorrelation weighted toward 120 BPM, then a dynamic programme that picks beats which sit on
// strong onsets and keep that tempo. The drop is the beat where the low end gets loudest fastest.
// Bars are counted from the drop, so the drop is always a downbeat: the edit cuts on bar lines.

import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const SAMPLE_RATE = 22050 // librosa's default; plenty for rhythm
const FFT_SIZE = 2048 // 93 ms window
const HOP = 512 // 23.2 ms between onset frames
const MEL_BANDS = 128
const TEMPO_PRIOR_BPM = 120 // librosa start_bpm: the prior's centre, one octave wide
const MIN_BPM = 60
const MAX_BPM = 200
const TIGHTNESS = 100 // librosa default: how hard the tracker holds the tempo
const LOW_END_HZ = 150 // kick and bass, where a drop shows first
const DROP_WINDOW_S = 2 // loudness compared over this long before and after each beat
const DROP_MIN_DB = 6 // a smaller rise is a build, not a drop: then bars count from the first beat

const frameTime = (frame) => (frame * HOP) / SAMPLE_RATE

function fail(message) {
  console.error(`beats: ${message}`)
  process.exit(1)
}

function flag(args, name, fallback) {
  const at = args.indexOf(name)
  return at === -1 ? fallback : args[at + 1]
}

/** Mono float PCM at SAMPLE_RATE, decoded by ffmpeg. */
function decode(file) {
  const run = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-'],
    { maxBuffer: 1 << 30 },
  )
  if (run.error) fail(`ffmpeg not found (${run.error.message}). Install ffmpeg first.`)
  if (run.status !== 0) fail(`ffmpeg could not read ${file}: ${run.stderr}`)
  const bytes = run.stdout
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
}

/** In-place radix-2 FFT on separate real and imaginary arrays. */
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len
    const wr = Math.cos(angle)
    const wi = Math.sin(angle)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const next = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = next
      }
    }
  }
}

/** Power spectra of centred, Hann-windowed frames (the signal is reflect-padded, as librosa does). */
function powerFrames(signal) {
  const pad = FFT_SIZE / 2
  const padded = new Float32Array(signal.length + 2 * pad)
  padded.set(signal, pad)
  for (let i = 0; i < pad; i++) {
    padded[pad - 1 - i] = signal[Math.min(i + 1, signal.length - 1)]
    padded[pad + signal.length + i] = signal[Math.max(signal.length - 2 - i, 0)]
  }
  const hann = Float64Array.from({ length: FFT_SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE))
  const count = 1 + Math.floor(signal.length / HOP)
  const bins = FFT_SIZE / 2 + 1
  const frames = []
  const re = new Float64Array(FFT_SIZE)
  const im = new Float64Array(FFT_SIZE)
  for (let f = 0; f < count; f++) {
    for (let i = 0; i < FFT_SIZE; i++) {
      re[i] = (padded[f * HOP + i] ?? 0) * hann[i]
      im[i] = 0
    }
    fft(re, im)
    const power = new Float64Array(bins)
    for (let b = 0; b < bins; b++) power[b] = re[b] * re[b] + im[b] * im[b]
    frames.push(power)
  }
  return frames
}

// Slaney mel scale, librosa's default (htk=False): linear to 1 kHz, logarithmic above.
const hzToMel = (hz) => (hz < 1000 ? hz / (200 / 3) : 15 + Math.log(hz / 1000) / (Math.log(6.4) / 27))
const melToHz = (mel) => (mel < 15 ? mel * (200 / 3) : 1000 * Math.exp((mel - 15) * (Math.log(6.4) / 27)))

/** Triangular mel filters with Slaney area normalisation. */
function melFilters() {
  const bins = FFT_SIZE / 2 + 1
  const binHz = Array.from({ length: bins }, (_, b) => (b * SAMPLE_RATE) / FFT_SIZE)
  const top = hzToMel(SAMPLE_RATE / 2)
  const edges = Array.from({ length: MEL_BANDS + 2 }, (_, i) => melToHz((i * top) / (MEL_BANDS + 1)))
  return Array.from({ length: MEL_BANDS }, (_, m) => {
    const [lo, mid, hi] = [edges[m], edges[m + 1], edges[m + 2]]
    const scale = 2 / (hi - lo)
    return binHz.map((hz) => Math.max(0, Math.min((hz - lo) / (mid - lo), (hi - hz) / (hi - mid))) * scale)
  })
}

/** Onset strength per frame: the mean rise, in dB, across mel bands since the previous frame. */
function onsetEnvelope(frames) {
  const filters = melFilters()
  const db = frames.map((power) =>
    filters.map((weights) => {
      let sum = 0
      for (let b = 0; b < weights.length; b++) if (weights[b]) sum += weights[b] * power[b]
      return 10 * Math.log10(Math.max(sum, 1e-10))
    }),
  )
  // librosa clips to 80 dB under the loudest band (power_to_db top_db).
  const peak = Math.max(...db.map((bands) => Math.max(...bands)))
  const floor = peak - 80
  // librosa (center=True) delays the envelope by FFT_SIZE / (2 * HOP) frames, 46 ms here. Kept, so
  // grids match librosa's and the cut lands a hair after the hit, never before it.
  const shift = FFT_SIZE / (2 * HOP)
  const onset = new Float64Array(frames.length)
  for (let f = 1; f + shift < frames.length; f++) {
    let rise = 0
    for (let m = 0; m < MEL_BANDS; m++) rise += Math.max(0, Math.max(db[f][m], floor) - Math.max(db[f - 1][m], floor))
    onset[f + shift] = rise / MEL_BANDS
  }
  return onset
}

/** Tempo from the onset autocorrelation, weighted by a log-normal prior around 120 BPM. */
function estimateTempo(onset) {
  const minLag = Math.floor((60 / MAX_BPM) * (SAMPLE_RATE / HOP))
  const maxLag = Math.ceil((60 / MIN_BPM) * (SAMPLE_RATE / HOP))
  const mean = onset.reduce((a, b) => a + b, 0) / onset.length
  const centred = onset.map((v) => v - mean)
  const weighted = []
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let sum = 0
    for (let t = lag; t < centred.length; t++) sum += centred[t] * centred[t - lag]
    const bpm = (60 * SAMPLE_RATE) / (HOP * lag)
    const prior = Math.exp(-0.5 * Math.log2(bpm / TEMPO_PRIOR_BPM) ** 2)
    weighted.push({ lag, score: Math.max(0, sum) * prior })
  }
  let best = 1
  for (let i = 1; i < weighted.length - 1; i++) if (weighted[i].score > weighted[best].score) best = i
  // A parabola through the peak and its neighbours gives the lag between whole frames.
  const [a, b, c] = [weighted[best - 1].score, weighted[best].score, weighted[best + 1].score]
  const offset = a - 2 * b + c === 0 ? 0 : (0.5 * (a - c)) / (a - 2 * b + c)
  const lag = weighted[best].lag + offset
  return { bpm: (60 * SAMPLE_RATE) / (HOP * lag), periodFrames: lag }
}

/** The onset envelope smoothed by a Gaussian a period wide, so a beat can sit just off a peak. */
function localScore(onset, periodFrames) {
  // librosa divides by the standard deviation (ddof 1), mean removed. The scale matters: TIGHTNESS
  // is weighed against these values, so a bigger divisor would hold the tempo harder than librosa does.
  const mean = onset.reduce((s, v) => s + v, 0) / onset.length
  const sd = Math.sqrt(onset.reduce((s, v) => s + (v - mean) ** 2, 0) / (onset.length - 1)) || 1
  const half = Math.round(periodFrames)
  const kernel = Array.from({ length: 2 * half + 1 }, (_, i) => Math.exp(-0.5 * (((i - half) * 32) / periodFrames) ** 2))
  const local = new Float64Array(onset.length)
  for (let t = 0; t < onset.length; t++) {
    let sum = 0
    for (let k = 0; k < kernel.length; k++) {
      const s = t + k - half
      if (s >= 0 && s < onset.length) sum += (onset[s] / sd) * kernel[k]
    }
    local[t] = sum
  }
  return local
}

/** Ellis's dynamic programme: each beat is a strong onset about one period after the last.
    Returns frame indexes, untrimmed. */
function trackBeats(local, periodFrames) {
  const score = new Float64Array(local.length)
  const back = new Int32Array(local.length).fill(-1)
  const from = Math.round(2 * periodFrames)
  const to = Math.round(periodFrames / 2)
  let started = false
  const threshold = 0.01 * Math.max(...local)
  for (let t = 0; t < local.length; t++) {
    let bestScore = -Infinity
    let bestPrev = -1
    for (let gap = to; gap <= from; gap++) {
      const prev = t - gap
      if (prev < 0) break
      const cost = -TIGHTNESS * Math.log(gap / periodFrames) ** 2
      if (score[prev] + cost > bestScore) {
        bestScore = score[prev] + cost
        bestPrev = prev
      }
    }
    // Before the music starts there is nothing to link to.
    score[t] = local[t] + (started && bestPrev >= 0 ? bestScore : 0)
    back[t] = started ? bestPrev : -1
    if (!started && local[t] > threshold) started = true
  }
  // End on the last local peak of the cumulative score that is at least half the median peak.
  const peaks = []
  for (let t = 1; t < score.length - 1; t++) if (score[t] > score[t - 1] && score[t] >= score[t + 1]) peaks.push(t)
  const sorted = peaks.map((t) => score[t]).sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0
  let end = peaks.filter((t) => score[t] >= 0.5 * median).at(-1) ?? score.length - 1
  const beats = []
  for (; end >= 0; end = back[end]) beats.unshift(end)
  return beats
}

/** librosa's trim: drop beats at the given ends weaker than half the section's RMS strength. */
function trim(beats, local, { head = true, tail = true } = {}) {
  const kept = [...beats]
  const rms = Math.sqrt(kept.reduce((s, b) => s + local[b] ** 2, 0) / Math.max(1, kept.length))
  while (head && kept.length && local[kept[0]] < 0.5 * rms) kept.shift()
  while (tail && kept.length && local[kept.at(-1)] < 0.5 * rms) kept.pop()
  return kept
}

/** Low-end loudness per frame in dB, for finding the drop. */
function lowEndDb(frames) {
  const topBin = Math.ceil((LOW_END_HZ * FFT_SIZE) / SAMPLE_RATE)
  return frames.map((power) => {
    let sum = 0
    for (let b = 1; b <= topBin; b++) sum += power[b]
    return 10 * Math.log10(Math.max(sum, 1e-10))
  })
}

/** The beat with the biggest jump in low-end loudness, comparing the windows before and after it. */
function findDrop(beatTimes, lowDb, duration) {
  const at = (s) => Math.min(lowDb.length - 1, Math.max(0, Math.round((s * SAMPLE_RATE) / HOP)))
  const mean = (a, b) => {
    let sum = 0
    for (let f = at(a); f < at(b); f++) sum += lowDb[f]
    return sum / Math.max(1, at(b) - at(a))
  }
  let best = { time: beatTimes[0], rise: -Infinity, index: 0 }
  beatTimes.forEach((time, index) => {
    if (time < DROP_WINDOW_S || time > duration - DROP_WINDOW_S) return
    const rise = mean(time, time + DROP_WINDOW_S) - mean(time - DROP_WINDOW_S, time)
    if (rise > best.rise) best = { time, rise, index }
  })
  return best
}

function analyse(file, fps, beatsPerBar) {
  const signal = decode(file)
  const duration = signal.length / SAMPLE_RATE
  const frames = powerFrames(signal)
  const onset = onsetEnvelope(frames)
  const { bpm, periodFrames } = estimateTempo(onset)
  const local = localScore(onset, periodFrames)
  const seconds = (f) => Math.round(frameTime(f) * 1000) / 1000
  const whole = trackBeats(local, periodFrames)
  const drop = findDrop(whole.map(seconds), lowEndDb(frames), duration)
  const hasDrop = drop.rise >= DROP_MIN_DB
  let beatFrames
  if (hasDrop) {
    // A quiet intro often runs a figure with hits on several phases, and one chain through the drop
    // drags it onto the wrong one. Track the intro on its own, then the rest from the drop on.
    const dropFrame = whole[drop.index]
    const before = Float64Array.from(local, (v, f) => (f < dropFrame - periodFrames / 4 ? v : 0))
    const intro = trackBeats(before, periodFrames).filter((f) => f < dropFrame - 0.75 * periodFrames)
    const after = whole.filter((f) => f >= dropFrame)
    beatFrames = [...trim(intro, local, { tail: false }), ...trim(after, local, { head: false })]
  } else {
    beatFrames = trim(whole, local)
  }
  const beats = beatFrames.map(seconds)
  const dropIndex = hasDrop ? beats.indexOf(seconds(whole[drop.index])) : 0
  const bars = beats.filter((_, i) => i >= dropIndex && (i - dropIndex) % beatsPerBar === 0)
  // Cuts land on whole video frames, so give each bar line its frame too.
  const toFrame = (t) => Math.round(t * fps)
  return {
    // The name only: the grid is pasted into the composition, and a full path would leak the user's folders.
    file: basename(file),
    duration: Math.round(duration * 1000) / 1000,
    bpm: Math.round(bpm * 100) / 100,
    beatSeconds: Math.round((60 / bpm) * 10000) / 10000,
    beats,
    drop: hasDrop ? beats[dropIndex] : null,
    dropRiseDb: Math.round(drop.rise * 10) / 10,
    beatsPerBar,
    bars,
    fps,
    barFrames: bars.map(toFrame),
    // The same bars as whole-frame times, ready for data-start (8.033, not 8.034).
    cutTimes: bars.map((t) => Math.round((toFrame(t) / fps) * 1000) / 1000),
  }
}

/** A beat list from a grid JSON, a HyperFrames beats JSON, or a bare array. */
function readBeats(file) {
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const list = Array.isArray(data) ? data : (data.beats ?? data.beatTimes)
  if (!Array.isArray(list)) fail(`${file} has no beats, beatTimes or top-level array`)
  return list.map(Number)
}

/** Pairs each beat of A with the nearest of B and reports where they disagree. */
function compare(fileA, fileB, tolerance) {
  const a = readBeats(fileA)
  const b = readBeats(fileB)
  const rows = a.map((t) => {
    const nearest = b.reduce((best, u) => (Math.abs(u - t) < Math.abs(best - t) ? u : best), Infinity)
    return { a: t, b: nearest, diff: Math.round((nearest - t) * 1000) / 1000 }
  })
  const within = rows.filter((r) => Math.abs(r.diff) <= tolerance)
  const off = rows.filter((r) => Math.abs(r.diff) > tolerance)
  const diffs = within.map((r) => Math.abs(r.diff))
  return {
    a: { file: fileA, count: a.length, first: a[0], last: a.at(-1) },
    b: { file: fileB, count: b.length, first: b[0], last: b.at(-1) },
    tolerance,
    matched: within.length,
    maxDiff: diffs.length ? Math.max(...diffs) : null,
    meanDiff: diffs.length ? Math.round((diffs.reduce((s, d) => s + d, 0) / diffs.length) * 1000) / 1000 : null,
    disagree: off,
  }
}

const args = process.argv.slice(2)
if (!args.length || args[0] === '--help') {
  console.log('usage: beats.mjs <audio> [--fps 30] [--beats-per-bar 4] [--out grid.json]\n       beats.mjs compare <a.json> <b.json> [--tolerance 0.05]')
  process.exit(args.length ? 0 : 1)
}
if (args[0] === 'compare') {
  if (args.length < 3) fail('compare needs two JSON files')
  console.log(JSON.stringify(compare(args[1], args[2], Number(flag(args, '--tolerance', 0.05))), null, 2))
} else {
  const grid = analyse(args[0], Number(flag(args, '--fps', 30)), Number(flag(args, '--beats-per-bar', 4)))
  const text = `${JSON.stringify(grid, null, 2)}\n`
  const out = flag(args, '--out', '')
  if (out) writeFileSync(out, text)
  console.log(
    `${grid.bpm} BPM, ${grid.beats.length} beats from ${grid.beats[0]} s, ` +
      (grid.drop === null ? `no drop (largest rise ${grid.dropRiseDb} dB), ` : `drop at ${grid.drop} s (+${grid.dropRiseDb} dB low end), `) +
      `bars every ${Math.round(grid.beatSeconds * grid.beatsPerBar * 1000) / 1000} s from ${grid.bars[0]} s`,
  )
  if (!out) console.log(text)
}
