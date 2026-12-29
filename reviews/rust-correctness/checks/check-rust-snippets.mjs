// Compiles every ```rust block in skills/rust-correctness/**/*.md with Clippy,
// so a sample in the docs cannot ship broken, and a FAIL sample cannot ship
// working. It also compiles reviews/rust-correctness/probes/*.md: samples that
// are not shown in the skill but prove a row in one of its tables.
//
//   node reviews/rust-correctness/checks/check-rust-snippets.mjs [filter]
//
// `filter` is an optional substring of a file path, to check one file while
// writing it (for example `async.md`).
//
// Each block becomes its own example target in the Cargo project under
// ./project, so each is its own crate. That matters for FAIL samples: an
// unresolved import stops rustc before the borrow checker runs, so two FAIL
// samples in one crate would hide each other.
//
// Samples are linted under the baseline the skill recommends: the toml block
// marked <!-- rust-lints: baseline --> in toolchain-and-lints.md is appended
// to each package manifest, and the toml block marked
// <!-- rust-clippy-config: baseline --> there, if any, becomes clippy.toml.
// dead_code and unused_variables are switched off on top of that, because a
// short sample never calls everything it defines.
//
// Samples are compiled as tests (--profile test), so the body of a #[test]
// function is type-checked and no sample needs a `fn main`. The cost: code
// under #[cfg(not(test))] would never be compiled, so a block that holds that
// text is rejected.
//
// What passes:
//   no marker      the block compiles with no error and no warning
//   rust-expect    every listed entry matches a diagnostic, and every
//                  diagnostic (error or warning) matches a listed entry
//
// Markers, each an HTML comment that fills one line directly above a block
// (blank lines between are fine, other text is not):
//   <!-- rust-expect: E0382 -->                  compiler error codes
//   <!-- rust-expect: clippy::unwrap_used -->    or lint names, comma separated
//   <!-- rust-expect: "extern blocks must be unsafe" -->
//                                                or, for an error that has no
//                                                code, a quoted piece of its text
//   <!-- rust-edition: 2021 -->                  default is 2024
//   <!-- rust-check: skip, reason -->            the reason is required
//
// A marker says which diagnostics fire, not where. A lint that fires on a
// different line of the block than the prose suggests still passes.
//
// A ```toml block is checked only when marked <!-- rust-manifest -->: it is
// written out as the Cargo.toml of an empty crate, and `cargo clippy` must
// accept it with no warning, so a misspelt key or a misspelt rustc, Clippy or
// Cargo lint name fails. rustdoc lint names are not checked.
//
// Nothing here is silent: a rust fence the parser does not understand, a
// marker with no block, and a run that finds no blocks all fail.
//
// RUST_TOOLCHAIN picks the toolchain (default 1.101.0, run as
// `cargo +1.101.0`, which rustup downloads if it is missing); set it to one you
// have, or to an empty string to use whatever `cargo` is on PATH.

import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_NAME = 'rust-correctness'
const DEFAULT_TOOLCHAIN = '1.101.0'
const EDITIONS = ['2024', '2021']
// Lints a sample trips only because it is a sample.
const SAMPLE_ALLOWS = ['dead_code', 'unused_variables']
// The only markers a toml block may carry. The two baseline ones are read from
// toolchain-and-lints.md further down.
const TOML_MARKERS = ['rust-manifest', 'rust-lints: baseline', 'rust-clippy-config: baseline']
// A quoted message fragment shorter than this could match almost any error.
const MIN_FRAGMENT_CHARS = 12
// cargo prints one JSON line per diagnostic and artifact; the default 1 MiB
// buffer is too small for a few hundred targets.
const MAX_CARGO_OUTPUT_BYTES = 256 * 1024 * 1024
// How much of cargo's own output to show when it fails outside the samples.
const STDERR_TAIL_CHARS = 3000

const here = join(fileURLToPath(import.meta.url), '..')
const root = join(here, '../../..')
const skill = join(root, 'skills', SKILL_NAME)
const probes = join(here, '../probes')
const toolchain = process.env.RUST_TOOLCHAIN ?? DEFAULT_TOOLCHAIN
const cargoArgs = toolchain ? [`+${toolchain}`] : []
const filter = process.argv[2] ?? ''

function markdownFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return markdownFiles(path)
    return path.endsWith('.md') ? [path] : []
  })
}

// Windows checkouts get CRLF endings, and the parsing below expects \n.
const readText = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const repoPath = (file) => relative(root, file).replaceAll('\\', '/')

// Any line that opens something that looks like a Rust code fence, in any
// spelling. Compared with what the parser understood, so a block written as
// ```rust,ignore or ~~~rust cannot drop out of the check unnoticed.
const RUST_LOOKING_FENCE = /^[\s>]*(`{3,}|~{3,})\s*(rust|rs)\b/i

// Walks a file line by line. A marker waits for the next rust or toml fence;
// any other text in between is reported, so a marker cannot be lost.
function parseBlocks(file, problems) {
  const lines = readText(file).split('\n')
  const where = (index) => `${repoPath(file)}:${index + 1}`
  const found = []
  let pending = []
  let understood = 0
  const dropPending = () => {
    for (const marker of pending) {
      problems.push(`${where(marker.index)}: marker "${marker.text}" is not directly above a rust or toml block`)
    }
    pending = []
  }
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (trimmed.startsWith('<!-- rust-')) {
      if (!trimmed.endsWith('-->')) {
        problems.push(`${where(i)}: a marker must open and close on one line`)
        continue
      }
      pending.push({ index: i, text: trimmed.slice('<!--'.length, -'-->'.length).trim() })
      continue
    }
    const fence = lines[i].match(/^(\s*)```(.*)$/)
    if (fence) {
      const indent = fence[1].length
      const lang = fence[2].trim()
      const start = i
      const body = []
      while (++i < lines.length && lines[i].trim() !== '```') body.push(lines[i].slice(indent))
      if (i >= lines.length) problems.push(`${where(start)}: code fence is never closed`)
      if (lang === 'rust' || lang === 'toml') {
        if (lang === 'rust') understood++
        found.push({ file, line: start + 2, lang, markers: pending.map((marker) => marker.text), code: body.join('\n') + '\n' })
        pending = []
      } else {
        dropPending()
      }
      continue
    }
    if (trimmed !== '') dropPending()
  }
  dropPending()
  const looksLikeRust = lines.filter((line) => RUST_LOOKING_FENCE.test(line)).length
  if (looksLikeRust !== understood) {
    problems.push(
      `${repoPath(file)}: ${looksLikeRust} lines open a Rust-looking fence but ${understood} blocks were parsed. Write the fence as exactly three backticks and "rust".`,
    )
  }
  return found
}

// "E0382, clippy::todo" or a quoted piece of the message, which may hold commas.
function parseExpect(text) {
  return [...text.matchAll(/"([^"]+)"|([^,\s][^,]*)/g)].map((match) =>
    match[1] ? { fragment: match[1], label: `"${match[1]}"` } : { code: match[2].trim(), label: match[2].trim() },
  )
}
const matches = (diagnostic, entry) => (entry.fragment ? diagnostic.text.includes(entry.fragment) : diagnostic.code === entry.code)

const problems = []
const blocks = []
const manifests = []
let skipped = 0
const files = [...markdownFiles(skill), ...(existsSync(probes) ? markdownFiles(probes) : [])]
for (const file of files) {
  if (filter && !repoPath(file).includes(filter)) continue
  for (const raw of parseBlocks(file, problems)) {
    const where = `${repoPath(raw.file)}:${raw.line}`
    if (raw.lang === 'toml') {
      for (const marker of raw.markers) {
        if (!TOML_MARKERS.includes(marker)) problems.push(`${where}: unknown marker "${marker}" on a toml block`)
      }
      if (raw.markers.includes('rust-manifest')) manifests.push({ where, text: raw.code })
      continue
    }
    const block = { where, code: raw.code, expect: [], edition: '2024' }
    let skip = false
    for (const marker of raw.markers) {
      if (marker.startsWith('rust-expect:')) {
        if (block.expect.length) problems.push(`${where}: two rust-expect markers. Put every entry in one.`)
        block.expect = parseExpect(marker.slice('rust-expect:'.length))
        if (!block.expect.length) problems.push(`${where}: rust-expect names no code`)
        for (const entry of block.expect) {
          if (entry.fragment && entry.fragment.length < MIN_FRAGMENT_CHARS) {
            problems.push(`${where}: fragment ${entry.label} is shorter than ${MIN_FRAGMENT_CHARS} characters`)
          }
        }
      } else if (marker.startsWith('rust-edition:')) {
        block.edition = marker.slice('rust-edition:'.length).trim()
        if (!EDITIONS.includes(block.edition)) problems.push(`${where}: unknown edition "${block.edition}"`)
      } else if (marker.startsWith('rust-check:')) {
        if (/^rust-check:\s*skip\s*,\s*\S/.test(marker)) skip = true
        else problems.push(`${where}: rust-check must be "skip, reason" with a reason`)
      } else {
        problems.push(`${where}: unknown marker "${marker}"`)
      }
    }
    if (/cfg\s*\(\s*not\s*\(\s*test\s*\)/.test(block.code)) {
      problems.push(`${where}: samples are compiled as tests, so code under cfg(not(test)) would never be checked`)
    }
    if (skip) skipped++
    else blocks.push(block)
  }
}

function failOnProblems() {
  if (!problems.length) return
  console.error(`\n${problems.length} problems:\n${problems.join('\n')}`)
  process.exit(1)
}

// Marker and fence problems stop the run before cargo, so a typo is reported
// as a typo and not as a pile of compile errors.
failOnProblems()
if (!blocks.length) {
  console.error(`No rust blocks found in the skill or its probes${filter ? ` matching "${filter}"` : ''}.`)
  process.exit(1)
}

// The lint baseline the skill recommends is the one its samples are held to.
const lintsFile = join(skill, 'resources/toolchain-and-lints.md')
const baseline = readText(lintsFile).match(/<!--\s*rust-lints: baseline\s*-->\n\s*```toml\n([\s\S]*?)```/)
if (!baseline) {
  console.error('No <!-- rust-lints: baseline --> toml block in resources/toolchain-and-lints.md')
  process.exit(1)
}
if (!/^\[lints\./m.test(baseline[1]) || /^\[(?!lints\.)/m.test(baseline[1])) {
  console.error('The baseline block must hold [lints.*] tables and nothing else.')
  process.exit(1)
}
const clippyConfig = readText(lintsFile).match(/<!--\s*rust-clippy-config: baseline\s*-->\n\s*```toml\n([\s\S]*?)```/)

const version = execFileSync('cargo', [...cargoArgs, 'clippy', '--version'], { encoding: 'utf8' }).trim()
// One target dir across runs, so the dependencies build once per machine.
const targetDir = process.env.RUST_SAMPLES_TARGET_DIR || join(tmpdir(), `${SKILL_NAME}-samples-target`)
const work = mkdtempSync(join(tmpdir(), 'rust-samples-'))
const targets = new Map()
let cargoStderr = ''
let buildFinished = false
try {
  cpSync(join(here, 'project'), work, { recursive: true })
  if (clippyConfig) writeFileSync(join(work, 'clippy.toml'), clippyConfig[1])
  for (const edition of EDITIONS) {
    const pkg = join(work, `e${edition}`)
    writeFileSync(join(pkg, 'Cargo.toml'), readText(join(pkg, 'Cargo.toml')) + '\n' + baseline[1])
    mkdirSync(join(pkg, 'examples'))
  }
  blocks.forEach((block, index) => {
    // A unique, readable target name: file stem, line, and position.
    const [path, line] = block.where.split(':')
    const stem = basename(path, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '_')
    const name = `${stem}_l${line}_${index}`
    writeFileSync(join(work, `e${block.edition}`, 'examples', `${name}.rs`), block.code)
    targets.set(name, { ...block, diagnostics: [], built: false })
  })

  const allows = SAMPLE_ALLOWS.map((lint) => `-A ${lint}`).join(' ')
  const run = spawnSync(
    'cargo',
    [...cargoArgs, 'clippy', '--workspace', '--examples', '--profile', 'test', '--keep-going', '--locked', '--message-format=json'],
    {
      cwd: work,
      encoding: 'utf8',
      maxBuffer: MAX_CARGO_OUTPUT_BYTES,
      env: { ...process.env, CARGO_TARGET_DIR: targetDir, RUSTFLAGS: allows, CARGO_TERM_COLOR: 'never' },
    },
  )
  if (run.error) throw run.error
  cargoStderr = run.stderr

  // rustc ends a failed crate with summary lines that carry no code.
  const isSummary = (text) => /^aborting due to|^\d+ warnings? emitted$/.test(text)
  for (const line of run.stdout.split('\n')) {
    if (!line.startsWith('{')) continue
    const message = JSON.parse(line)
    if (message.reason === 'build-finished') buildFinished = true
    const target = targets.get(message.target?.name)
    if (!target || !message.target.kind.includes('example')) continue
    if (message.reason === 'compiler-artifact') target.built = true
    if (message.reason !== 'compiler-message') continue
    const diagnostic = message.message
    if (!['error', 'warning'].includes(diagnostic.level) || isSummary(diagnostic.message)) continue
    const span = diagnostic.spans.find((candidate) => candidate.is_primary)
    target.diagnostics.push({
      level: diagnostic.level,
      code: diagnostic.code?.code ?? null,
      text: diagnostic.message,
      line: span ? span.line_start : null,
    })
  }

  // cargo stops before the build-finished line when it cannot resolve,
  // download or start. Checking the samples is pointless then.
  if (buildFinished) {
    const show = (diagnostic) =>
      `${diagnostic.level}${diagnostic.code ? `[${diagnostic.code}]` : ''}${diagnostic.line ? ` at block line ${diagnostic.line}` : ''}: ${diagnostic.text}`
    for (const target of targets.values()) {
      const errors = target.diagnostics.filter((diagnostic) => diagnostic.level === 'error')
      if (target.expect.length) {
        for (const entry of target.expect) {
          if (!target.diagnostics.some((diagnostic) => matches(diagnostic, entry))) {
            const got = [...new Set(target.diagnostics.map((diagnostic) => diagnostic.code ?? diagnostic.text))].join(', ') || 'no diagnostics'
            problems.push(`${target.where}: expected ${entry.label}, got ${got}`)
          }
        }
        for (const diagnostic of target.diagnostics) {
          if (!target.expect.some((entry) => matches(diagnostic, entry))) problems.push(`${target.where}: unexpected ${show(diagnostic)}`)
        }
        // A sample that only expects lints must still compile.
        if (!errors.length && !target.built) problems.push(`${target.where}: was not built, see the cargo output below`)
      } else {
        for (const diagnostic of target.diagnostics) problems.push(`${target.where}: ${show(diagnostic)}`)
        if (!target.diagnostics.length && !target.built) problems.push(`${target.where}: was not built, see the cargo output below`)
      }
    }

    // Manifest samples: cargo must load each one and recognise every key in it.
    manifests.forEach((manifest, index) => {
      const dir = join(work, `manifest${index}`)
      mkdirSync(join(dir, 'src'), { recursive: true })
      // An empty [workspace] stops cargo from adopting the samples workspace above.
      writeFileSync(join(dir, 'Cargo.toml'), /^\[workspace[\].]/m.test(manifest.text) ? manifest.text : `${manifest.text}\n[workspace]\n`)
      writeFileSync(join(dir, 'src/lib.rs'), '')
      // Starting from the samples lockfile keeps a sample's dependencies on the
      // pinned versions, so a new release of one cannot change the result.
      copyFileSync(join(here, 'project/Cargo.lock'), join(dir, 'Cargo.lock'))
      // `cargo metadata` loads a manifest without reporting unused keys, so
      // this lints an empty crate instead.
      const lint = spawnSync('cargo', [...cargoArgs, 'clippy'], {
        cwd: dir,
        encoding: 'utf8',
        maxBuffer: MAX_CARGO_OUTPUT_BYTES,
        env: { ...process.env, CARGO_TARGET_DIR: join(targetDir, 'manifests'), CARGO_TERM_COLOR: 'never' },
      })
      // The crate is empty, so Cargo's own unused_dependencies lint always
      // fires on a sample that lists a dependency. That one is not the
      // sample's fault.
      const complaints = lint.stderr
        .split('\n')
        .filter((line) => /^(error|warning)/.test(line))
        .filter((line) => !/^warning: unused dependency|generated \d+ warnings?$/.test(line))
      if (lint.status !== 0 || complaints.length) {
        problems.push(`${manifest.where}: manifest: ${complaints.join(' | ') || lint.stderr.trim()}`)
      }
    })
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}

if (!buildFinished) {
  console.error(`cargo did not finish the build. Its output:\n${cargoStderr.slice(-STDERR_TAIL_CHARS)}`)
  process.exit(1)
}
const expectedToFail = [...targets.values()].filter((target) => target.expect.length).length
console.log(version)
console.log(`${targets.size} blocks checked: ${targets.size - expectedToFail} must compile clean, ${expectedToFail} must fail as marked`)
if (manifests.length) console.log(`${manifests.length} manifest samples loaded by cargo`)
if (skipped) console.log(`${skipped} blocks skipped by marker`)
if (problems.some((problem) => problem.includes('was not built'))) {
  console.error(`\ncargo stderr (tail):\n${cargoStderr.slice(-STDERR_TAIL_CHARS)}`)
}
failOnProblems()
console.log('All Rust samples behave as marked.')
