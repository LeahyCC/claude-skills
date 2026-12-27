#!/usr/bin/env node
// Compares a doc before and after a trim. A trim may remove facts, never add
// or change them, so anything new fails and anything gone is listed.
//
//   git show HEAD:README.md > before.md
//   node check-trim.mjs before.md README.md
//
// FAIL  a number, code block, inline code or outside link the original lacks
// LOOK  something a person should read: a new picture, a new link inside the
//       docs, a number used more often, a warning that was cut or reworded
// GONE  a number, code block or link that was cut, for the trim report
//
// Exit 0 when nothing fails, 1 when something does, 2 when it cannot run.
// It compares text. It cannot tell that a reworded sentence changed meaning.

import { readFileSync } from 'node:fs'

const FENCE = /^[ \t]*(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^[ \t]*\1[`~]*[ \t]*$/gm
const PICTURE_LANGS = new Set(['', 'text', 'txt', 'ascii', 'mermaid'])
const UNITS = {
  seconds: 's', second: 's', secs: 's', sec: 's', minutes: 'min', minute: 'min', mins: 'min',
  hours: 'h', hour: 'h', hrs: 'h', days: 'd', day: 'd', percent: '%',
}
const UNIT = `%|${Object.keys(UNITS).join('|')}|ms|s|min|h|d|[KMGT]i?B|px|rem|em`
// The lookbehind skips digits inside a word, such as the 8 in "utf8".
const NUMBER = new RegExp(`(?<![\\w.])[$€£]?v?\\d[\\d,]*(?:[.:/-]\\d+)*(?:\\s?(?:${UNIT})(?![\\w]))?`, 'g')
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const WARNING = /\b(must|never|do not|don't|cannot|can't|only|warning|caution|unless)\b/i

function normaliseNumber(raw) {
  const compact = raw.replace(/,(?=\d{3})/g, '').replace(/[,\s]/g, '')
  return compact.replace(/[a-z]+$/i, (unit) => UNITS[unit.toLowerCase()] ?? unit)
}

function countBy(items) {
  const counts = new Map()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return counts
}

function read(text) {
  const doc = text.replace(/\r\n/g, '\n')
  const blocks = []
  let prose = doc.replace(FENCE, (_, _fence, info, body) => {
    blocks.push({ lang: info.trim().split(/\s+/)[0].toLowerCase(), body: body.replace(/[ \t]+$/gm, '').trimEnd() })
    return '\n'
  })

  const inline = [...prose.matchAll(/(`+)(.+?)\1/g)].map((m) => m[2].trim())
  prose = prose.replace(/(`+)(.+?)\1/g, ' ')

  const links = [
    ...[...prose.matchAll(/\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
    ...[...prose.matchAll(/^[ \t]*\[[^\]]+\]:\s*<?([^\s>]+)/gm)].map((m) => m[1]),
    ...[...prose.matchAll(/(?<![(<:\w])<?(https?:\/\/[^\s)>\]]+)/g)].map((m) => m[1].replace(/[.,;:]+$/, '')),
  ]
  prose = prose
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/^[ \t]*\[[^\]]+\]:.*$/gm, '')
    .replace(/<?https?:\/\/[^\s)>\]]+>?/g, ' ')
    // A list that lost a step is renumbered, which is not a changed fact.
    .replace(/^([ \t>]*)\d+[.)][ \t]/gm, '$1')

  return {
    doc,
    blocks,
    inline,
    links,
    prose,
    numbers: countBy([...prose.matchAll(NUMBER)].map((m) => normaliseNumber(m[0]))),
    words: prose.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length,
  }
}

const oneLine = (s) => s.replace(/\s+/g, ' ').trim()
const flat = (s) => oneLine(s.replace(/[*_>#]/g, ''))
const clip = (s) => (s.length > 100 ? `${s.slice(0, 97)}...` : s)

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
  for (const { body } of before.blocks) if (!newBlocks.has(body)) gone.push(`code block: ${clip(oneLine(body))}`)

  for (const code of new Set(after.inline)) if (!before.doc.includes(code)) fail.push(`new inline code: ${code}`)

  for (const link of new Set(after.links)) {
    if (before.links.includes(link)) continue
    if (/^[a-z][a-z\d+.-]*:/i.test(link)) fail.push(`new outside link: ${link}`)
    else look.push(`new link inside the docs, check it resolves: ${link}`)
  }
  for (const link of new Set(before.links)) if (!after.links.includes(link)) gone.push(`link: ${link}`)

  for (const [number, count] of after.numbers) {
    const had = before.numbers.get(number) ?? 0
    const word = NUMBER_WORDS[Number(number)]
    if (had === 0 && word && new RegExp(`\\b${word}\\b`, 'i').test(before.prose)) continue
    if (had === 0) fail.push(`new or changed number: ${number}`)
    else if (count > had) look.push(`number used more often than before: ${number} (${had} -> ${count})`)
  }
  for (const [number] of before.numbers) if (!after.numbers.has(number)) gone.push(`number: ${number}`)

  const afterProse = flat(after.prose)
  for (const sentence of before.prose.split(/(?<=[.!?])\s+|\n{2,}/).map(flat)) {
    if (WARNING.test(sentence) && !afterProse.includes(sentence)) {
      look.push(`limit or warning cut or reworded: ${clip(sentence)}`)
    }
  }
  return { fail, look, gone }
}

const paths = process.argv.slice(2)
if (paths.length !== 2) {
  console.error('usage: node check-trim.mjs <before.md> <after.md>')
  process.exit(2)
}
let docs
try {
  docs = paths.map((path) => read(readFileSync(path, 'utf8')))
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
