#!/usr/bin/env node
// Compares a doc before and after a trim. A trim may remove facts, never add
// or change them, so anything new fails and anything gone is listed.
//
//   git show HEAD:README.md > before.md
//   node check-trim.mjs before.md README.md
//
// FAIL  a number, code block, inline code or outside link the original lacks, or
//       a link whose text now goes somewhere else
// LOOK  something a person should read: a new picture, a new link inside the
//       docs, a number or name used more often, two facts in the other order, fewer
//       numbered steps, a limit or warning that was cut, added or reworded,
//       words the original lacks
// GONE  a number, code block or link that was cut, for the trim report
//
// Exit 0 when nothing fails, 1 when something does, 2 when it cannot run.
//
// It is a net with holes, not proof that a trim is safe. Read both versions too.
// Holes we know of:
// - steps in a new order, or the same words in another order ("A calls B")
// - a word dropped from a sentence with no limit word in it, or the front of a
//   hyphenated one ("non-blocking" to "blocking")
// - a warning reworded in one place that stands word for word in another
// - two links with the same text ("here") that trade targets
// - a number changed to the word "one", or to a number the doc already has when
//   another use of that one was cut: the old number is only listed as GONE
// - a number that starts a line inside a list, which reads as a step number

import { readFileSync } from 'node:fs'

const QUOTE = /^[ \t]*(?:>[ \t]?)+/
const BULLET = /^ {0,3}[-*+][ \t]/
const STEP = /^([ \t]*)\d+[.)][ \t]/
const LINK_LABEL = /^[ \t]*\[(?!\^)([^\]]+)\]:[ \t]*<?([^\s>]+)>?[ \t]*(["'(].*)?$/gm
const FENCE = /^([ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)?)(`{3,}|~{3,})([^`]*)$/
const INDENT = /^(?: {4}|\t)/
const PICTURE_LANGS = new Set(['', 'text', 'txt', 'ascii', 'mermaid'])

const UNITS = {
  nanoseconds: 'ns', nanosecond: 'ns', microseconds: 'μs', microsecond: 'μs', milliseconds: 'ms', millisecond: 'ms',
  seconds: 's', second: 's', secs: 's', sec: 's', minutes: 'min', minute: 'min', mins: 'min',
  hours: 'h', hour: 'h', hrs: 'h', days: 'd', day: 'd', weeks: 'wk', week: 'wk', months: 'mo', month: 'mo',
  years: 'yr', year: 'yr', percent: '%', am: 'am', pm: 'pm', bytes: 'B', byte: 'B',
  kilobytes: 'KB', megabytes: 'MB', gigabytes: 'GB', terabytes: 'TB',
}
const UNIT = `%|${Object.keys(UNITS).join('|')}|ns|μs|ms|s|min|h|d|[kmgtp]i?b(?:ps|/s)?|[kmg]?hz|px|rem|em|mm|cm|km|kg|°[cf]`
// The lookbehind skips digits inside a word, such as the 8 in "utf8". NAME finds those.
const NUMBER = new RegExp(
  '(?<!\\w|\\d\\.)[-−]?[$€£]?v?(?:\\.\\d+|(?:\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d[\\d_]*)(?:[.:/-]\\d+)*)' +
    '(?:-(?:alpha|beta|rc|pre|preview|next|canary|dev)(?:[.-]?\\d+)*)?' +
    `(?:[\\s-]?(?:${UNIT})(?!\\w)|[a-zμ°]\\w*)?`,
  'gi',
)
const NAME = /(?<![\w-])(?!v\d)[a-z][a-z_-]*\d+(?:[.-]?\w+)*/gi

const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const TIMES = { hundred: 100, k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 }
const BIG = 'hundred|thousand|million|billion'

const LIMIT =
  /\b(must|never|not|\w+n't|cannot|no|none|without|only|unless|except|until|avoid|neither|nor|rarely|should|may|might|required|optional|warning|caution|under|over|at least|at most|up to|(?:less|more|fewer) than|minimum|maximum)\b|[<>≤≥]|\d\+/i

// "three times", "3 times", "10k" and "10,000" are one fact in two spellings, so
// both sides are put into digits first. A lone "one" stays a word: it is too
// often not a number ("one of these").
function spellInDigits(prose) {
  const times = (_, n, big) => String(Number((Number(n.replace(/,/g, '')) * TIMES[big.toLowerCase()]).toPrecision(12)))
  return prose
    .replace(new RegExp(`\\b(${TENS.join('|')})(?:[ -](${SMALL.slice(1, 10).join('|')}))?\\b`, 'gi'), (_, ten, one) =>
      String((TENS.indexOf(ten.toLowerCase()) + 2) * 10 + (one ? SMALL.indexOf(one.toLowerCase()) : 0)),
    )
    .replace(new RegExp(`\\b(${SMALL.join('|')})\\b`, 'gi'), (word, _, at, all) => {
      const isCount = word.toLowerCase() !== 'one' || new RegExp(`^[ -](?:${Object.keys(UNITS).join('|')}|${BIG})\\b`, 'i').test(all.slice(at + 3))
      return isCount ? String(SMALL.indexOf(word.toLowerCase())) : word
    })
    .replace(/\btwice\b/gi, '2 times')
    .replace(new RegExp(`\\ba (?=(?:${BIG})\\b)`, 'gi'), '1 ')
    .replace(new RegExp(`(?<![\\w.])(\\d[\\d,]*(?:\\.\\d+)?)[ -]?(${BIG})\\b`, 'gi'), times)
    .replace(/(?<![\w.])(\d[\d,]*(?:\.\d+)?)([kKMB])\b/g, times)
}

function normaliseNumber(raw) {
  const compact = raw.replace(/[,\s_]/g, '').replace('−', '-').replace(/(\d)-(?=[a-z]+$)/i, '$1')
  return compact.replace(/[a-zμ]+$/i, (unit) => UNITS[unit.toLowerCase()] ?? unit)
}

function countBy(items) {
  const counts = new Map()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return counts
}

// Pulls out fenced and indented code, quoted or not, and returns the rest.
function splitCode(doc) {
  const blocks = []
  const prose = []
  let fence = null
  let indented = null
  let inList = false
  let afterBlank = true
  let steps = 0
  for (const raw of doc.split('\n')) {
    if (fence?.quoted && !QUOTE.test(raw)) fence = null
    if (fence) {
      const line = fence.quoted ? raw.replace(QUOTE, '') : raw
      if (fence.end.test(line)) fence = null
      else fence.block.lines.push(line.replace(fence.indent, ''))
      continue
    }
    const line = raw.replace(QUOTE, '')
    const open = line.match(FENCE)
    if (open) {
      const [, before, mark, info] = open
      const block = { lang: info.trim().split(/\s+/)[0].toLowerCase(), lines: [] }
      blocks.push(block)
      fence = {
        block,
        quoted: QUOTE.test(raw),
        end: new RegExp(`^[ \\t]*${mark}[\`~]*[ \\t]*$`),
        indent: new RegExp(`^[ \\t]{0,${before.length}}`),
      }
      prose.push('')
      indented = null
      afterBlank = true
      continue
    }
    if (!line.trim()) {
      indented?.lines.push('')
      prose.push('')
      afterBlank = true
      continue
    }
    // Four spaces make code, except under a list item, where they are its text.
    if (INDENT.test(line) && !inList && (afterBlank || indented)) {
      if (!indented) blocks.push((indented = { lang: 'indented', lines: [] }))
      indented.lines.push(line.replace(INDENT, ''))
      continue
    }
    indented = null
    // Inside a paragraph only "1." starts a list. "up to\n30. Then" is a number.
    const isStep = STEP.test(line) && (afterBlank || inList || /^\s*1[.)]/.test(line))
    if (isStep) steps++
    inList = isStep || BULLET.test(line) || (inList && (!afterBlank || /^\s/.test(line)))
    afterBlank = false
    // A list that lost a step is renumbered, which is not a changed fact.
    prose.push(isStep ? line.replace(STEP, '$1- ') : line)
  }
  return {
    blocks: blocks.map(({ lang, lines }) => ({ lang, body: lines.map((l) => l.trimEnd()).join('\n').trimEnd() })),
    prose: prose.join('\n'),
    steps,
  }
}

function readLinks(prose) {
  const labels = new Map([...prose.matchAll(LINK_LABEL)].map((m) => [m[1].toLowerCase(), m[2]]))
  const body = prose.replace(LINK_LABEL, '')
  const bare = body.replace(/\]\([^)]*\)/g, ']')
  return [
    ...[...prose.matchAll(/(?:\[([^[\]]*))?\]\(\s*<?([^)\s>]+)/g)].map((m) => ({ text: m[1], url: m[2] })),
    ...[...body.matchAll(/\[([^[\]]+)\](?:\[([^\]]*)\]|(?![[(]))/g)].map((m) => ({ text: m[1], url: labels.get((m[2] || m[1]).toLowerCase()) })),
    ...[...labels.values()].map((url) => ({ url })),
    ...[...bare.matchAll(/https?:\/\/[^\s<>)\]"']+/g)].map((m) => ({ url: m[0].replace(/[.,;:!?*_]+$/, '') })),
  ]
    .filter((link) => link.url)
    .map(({ text, url }) => ({ text: flat(text ?? '').toLowerCase(), url }))
}

function read(text) {
  const doc = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const code = splitCode(doc)
  const inline = [...code.prose.matchAll(/(`+)(.+?)\1/g)].map((m) => m[2].trim())
  // Link text keeps its code, less anything that would read as a link.
  const withLinks = code.prose.replace(/(`+)(.+?)\1/g, (_, _tick, span) => span.replace(/[[\]()<>:]/g, ''))
  const prose = code.prose
    .replace(/(`+)(.+?)\1/g, ' ')
    .replace(/’/g, "'")
    .replace(/(?<!\w)_+|_+(?!\w)/g, '')
    // A link title is text the reader sees, so it stays: [text](url "title").
    .replace(/\]\(\s*[^)\s]*([^)]*)\)/g, ']$1')
    .replace(LINK_LABEL, '$3')
    .replace(/\]\[[^\]]*\]/g, ']')
    .replace(/<?https?:\/\/[^\s)>\]]+>?/g, ' ')

  // NFKC turns "½", "10²" and both micro signs into plain characters.
  const digits = spellInDigits(prose.normalize('NFKC'))
  return {
    doc,
    blocks: code.blocks,
    inline,
    links: readLinks(withLinks),
    prose,
    sentences: prose.split(/(?<=[.!?])\s+|\n{2,}|\n(?=[ \t]*(?:[-*+|]|#+ ))/).map(flat).filter(Boolean),
    numbers: [...digits.matchAll(NUMBER)].map((m) => normaliseNumber(m[0])),
    names: [...prose.matchAll(NAME)].map((m) => m[0]),
    steps: code.steps,
    vocabulary: wordSet(digits.replace(NUMBER, ' ')),
    words: prose.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
  }
}

const oneLine = (s) => s.replace(/\s+/g, ' ').trim()
const flat = (s) => oneLine(s.replace(/^\s*(?:#+|[-+*])\s+/, '').replace(/\*+|(?<!\w)_+|_+(?!\w)/g, ''))
const clip = (s) => (s.length > 100 ? `${s.slice(0, 97)}...` : s)
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordSet = (s) => new Set(s.toLowerCase().replace(/’/g, "'").match(/(?<![\p{L}\p{N}])\p{L}[\p{L}']*/gu))

// Whole token only: "--force" is not in "--force-with-lease".
const hasToken = (text, token) => new RegExp(`(?<![\\w-])${escape(token)}(?![\\w-])`).test(text)
// "Python 3", "Python-3" and "Python3" are the same name.
const hasName = (text, name) =>
  new RegExp(`${[...name.replace(/[_-]/g, '')].map(escape).join('[\\s_-]*')}(?!\\w|\\.\\d)`, 'i').test(text)

// Neighbours that always came in the other order before, such as two limits
// that traded places. Moving a section can cause this too.
function swapped(before, after) {
  const pairs = new Set()
  after.forEach((b, i) => {
    const a = after[i - 1]
    if (i === 0 || a === b || !before.includes(b)) return
    if (before.indexOf(a) > before.lastIndexOf(b)) pairs.add(`${clip(oneLine(a))}, then ${clip(oneLine(b))}`)
  })
  return pairs
}

function compare(before, after) {
  const fail = []
  const look = []
  const gone = []

  const oldBlocks = new Set(before.blocks.map((b) => b.body))
  for (const { lang, body } of after.blocks) {
    if (oldBlocks.has(body)) continue
    const line = clip(oneLine(body))
    if (PICTURE_LANGS.has(lang)) look.push(`new or changed picture, check it against the text: ${line}`)
    else fail.push(`new or changed code block: ${line}`)
  }
  const newBlocks = new Set(after.blocks.map((b) => b.body))
  for (const { lang, body } of before.blocks) {
    if (newBlocks.has(body)) continue
    gone.push(`code block: ${clip(oneLine(body))}`)
    // Four spaces can also be the text of an admonition or a footnote.
    if (lang === 'indented' && LIMIT.test(body)) look.push(`limit or warning cut or reworded: ${clip(oneLine(body))}`)
  }

  for (const code of new Set(after.inline)) {
    if (before.inline.includes(code) || hasToken(before.prose, code)) continue
    if (hasToken(before.doc, code)) look.push(`inline code that was part of something longer: ${code}`)
    else fail.push(`new inline code: ${code}`)
  }

  const oldUrls = before.links.map((l) => l.url)
  const newUrls = after.links.map((l) => l.url)
  for (const link of new Set(newUrls)) {
    if (oldUrls.includes(link)) continue
    if (/^[a-z][a-z\d+.-]*:/i.test(link)) fail.push(`new outside link: ${link}`)
    else look.push(`new link inside the docs, check it resolves: ${link}`)
  }
  for (const { text, url } of after.links) {
    const was = before.links.filter((l) => text && l.text === text).map((l) => l.url)
    if (was.length && !was.includes(url)) fail.push(`link "${text}" now goes to ${url}, not ${was[0]}`)
  }
  for (const link of new Set(oldUrls)) if (!newUrls.includes(link)) gone.push(`link: ${link}`)

  const oldNumbers = countBy(before.numbers)
  const newNumbers = countBy(after.numbers)
  for (const [number, count] of newNumbers) {
    const had = oldNumbers.get(number) ?? 0
    if (had === 0 && number === '1' && /\b(one|once)\b/i.test(before.prose)) continue
    if (had === 0) fail.push(`new or changed number: ${number}`)
    else if (count > had) look.push(`number used more often than before: ${number} (${had} -> ${count})`)
  }
  const oldNames = countBy(before.names)
  for (const [name, count] of countBy(after.names)) {
    const had = oldNames.get(name) ?? count
    if (!hasName(before.doc, name)) fail.push(`new or changed name with a number in it: ${name}`)
    else if (count > had) look.push(`name used more often than before: ${name} (${had} -> ${count})`)
  }
  for (const [number] of oldNumbers) if (!newNumbers.has(number)) gone.push(`number: ${number}`)

  for (const [then, now] of [
    [before.numbers, after.numbers],
    [before.inline, after.inline],
    [before.blocks.map((b) => b.body), after.blocks.map((b) => b.body)],
  ]) {
    for (const pair of swapped(then, now)) look.push(`in the other order than before, check they did not trade places: ${pair}`)
  }

  if (after.steps < before.steps) look.push(`numbered steps ${before.steps} -> ${after.steps}, check the reader can still finish`)

  const beforeProse = before.sentences.join(' ')
  const afterProse = after.sentences.join(' ')
  for (const sentence of before.sentences) {
    if (LIMIT.test(sentence) && !afterProse.includes(sentence)) look.push(`limit or warning cut or reworded: ${clip(sentence)}`)
  }
  for (const sentence of after.sentences) {
    if (LIMIT.test(sentence) && !beforeProse.includes(sentence)) look.push(`limit or warning new or reworded: ${clip(sentence)}`)
  }

  const oldWords = new Set([...wordSet(before.doc), ...before.vocabulary])
  const newWords = [...after.vocabulary].filter((w) => !oldWords.has(w))
  if (newWords.length) look.push(`words the original does not use: ${newWords.join(', ')}`)
  return { fail, look, gone }
}

// Windows PowerShell 5.1 writes UTF-16 when it redirects "git show" to a file.
function load(path) {
  const bytes = readFileSync(path)
  return bytes.toString(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf16le' : 'utf8')
}

const paths = process.argv.slice(2)
if (paths.length !== 2) {
  console.error('usage: node check-trim.mjs <before.md> <after.md>')
  process.exit(2)
}
let docs
try {
  docs = paths.map((path) => read(load(path)))
} catch (err) {
  console.error(err.message)
  process.exit(2)
}

const [before, after] = docs
if (before.words === 0) {
  console.error(`${paths[0]} has no words in it, so there is nothing to compare.`)
  process.exit(2)
}
const { fail, look, gone } = compare(before, after)
for (const line of fail) console.log(`FAIL  ${line}`)
for (const line of look) console.log(`LOOK  ${line}`)
for (const line of gone) console.log(`GONE  ${line}`)
console.log(`Words: ${before.words} -> ${after.words} (code blocks not counted)`)
console.log(fail.length ? `${fail.length} facts the original does not have.` : 'No new numbers, code or outside links.')
process.exitCode = fail.length ? 1 : 0
