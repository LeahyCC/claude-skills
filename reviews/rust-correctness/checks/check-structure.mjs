// Checks the parts of the rust-correctness skill that the compiler cannot:
//   - relative links and their heading anchors resolve
//   - a long file has a contents list, and the list matches its headings
//   - every resource is in the SKILL.md "Where to read" table and the README
//     "Coverage" table
//   - the counts and versions that are written in several places agree
//   - no em or en dash slipped in
//
//   node reviews/rust-correctness/checks/check-structure.mjs
//
// Not checked: links with a title, reference-style links, and web links (a
// link check ran by hand, recorded in SOURCES.md).

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKILL_NAME = 'rust-correctness'
// A file longer than this needs a contents list (CONTRIBUTING.md).
const CONTENTS_AFTER_LINES = 100
const TEXT_FILE = /\.(md|mjs|toml|yml)$/
const root = join(fileURLToPath(import.meta.url), '../../../..')
const skill = join(root, 'skills', SKILL_NAME)
const reviews = join(root, 'reviews', SKILL_NAME)
// En dash and em dash, built from their code points so this file holds neither.
const DASHES = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']')

const readText = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const rel = (file) => relative(root, file).replaceAll('\\', '/')
function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return filesUnder(path)
    return TEXT_FILE.test(path) ? [path] : []
  })
}

// Blanks every line inside a code fence. A fence opens only on a line that
// starts with three backticks, so a triple backtick in the middle of a
// sentence does not flip prose and code for the rest of the file.
function withoutFences(text) {
  let inFence = false
  return text
    .split('\n')
    .map((line) => {
      const isFence = /^\s*```/.test(line)
      if (isFence) inFence = !inFence
      return inFence || isFence ? '' : line
    })
    .join('\n')
}

const headingsOf = (file, level) =>
  withoutFences(readText(file))
    .split('\n')
    .map((line) => line.match(/^(#{1,6})\s+(.*)$/))
    .filter((match) => match && (!level || match[1].length === level))
    .map((match) => match[2].trim())

// The anchor GitHub gives a heading: lower case, punctuation dropped, spaces
// to hyphens. A repeated heading gets -1, -2 and so on.
function headingAnchors(file) {
  const seen = new Map()
  const anchors = new Set()
  for (const heading of headingsOf(file)) {
    const slug = heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')
    const count = seen.get(slug) ?? 0
    seen.set(slug, count + 1)
    anchors.add(count ? `${slug}-${count}` : slug)
  }
  return anchors
}

// The text of one "## Heading" section, without its fenced code.
function section(file, heading) {
  const lines = withoutFences(readText(file)).split('\n')
  const start = lines.indexOf(`## ${heading}`)
  if (start === -1) return null
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith('## '))
  return rest.slice(0, end === -1 ? rest.length : end).join('\n')
}

const problems = []
const files = [...filesUnder(skill), ...filesUnder(reviews)]
let links = 0
for (const file of files) {
  const text = readText(file)
  text.split('\n').forEach((line, index) => {
    if (DASHES.test(line)) problems.push(`${rel(file)}:${index + 1}: em or en dash`)
  })
  if (!file.endsWith('.md')) continue

  // Relative links only. Code spans are dropped so `a[i](x)` is not a link.
  const prose = withoutFences(text).replace(/`[^`\n]*`/g, '')
  for (const match of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1]
    if (/^(https?:|mailto:)/.test(target)) continue
    links++
    const [pathPart, anchor] = target.split('#')
    const path = pathPart ? join(dirname(file), pathPart) : file
    if (!existsSync(path)) {
      problems.push(`${rel(file)}: link to ${target} does not resolve`)
    } else if (anchor && path.endsWith('.md') && !headingAnchors(path).has(anchor)) {
      problems.push(`${rel(file)}: no heading for #${anchor} in ${rel(path)}`)
    }
  }

  if (!file.startsWith(skill)) continue
  const lineCount = text.replace(/\n+$/, '').split('\n').length
  const contents = section(file, 'Contents')
  if (lineCount > CONTENTS_AFTER_LINES && contents === null) {
    problems.push(`${rel(file)}: ${lineCount} lines and no "## Contents" list`)
  }
  if (contents !== null) {
    const listed = contents.split('\n').filter((line) => line.startsWith('- ')).map((line) => line.slice(2).trim())
    const actual = headingsOf(file, 2).filter((heading) => heading !== 'Contents')
    if (listed.join('\n') !== actual.join('\n')) {
      const missing = actual.filter((heading) => !listed.includes(heading))
      const extra = listed.filter((heading) => !actual.includes(heading))
      const detail = [missing.length && `not listed: ${missing.join(', ')}`, extra.length && `no such heading: ${extra.join(', ')}`]
      problems.push(`${rel(file)}: Contents does not match the headings (${detail.filter(Boolean).join('; ') || 'order differs'})`)
    }
  }
}

// Every resource is routed to from the entry file and listed in the README.
const resources = readdirSync(join(skill, 'resources')).filter((name) => name.endsWith('.md'))
const whereToRead = section(join(skill, 'SKILL.md'), 'Where to read') ?? ''
const coverage = section(join(skill, 'README.md'), 'Coverage') ?? ''
for (const name of resources) {
  if (!whereToRead.includes(`(./resources/${name})`)) problems.push(`SKILL.md "Where to read" does not link resources/${name}`)
  if (!coverage.includes(`(./resources/${name})`)) problems.push(`README.md "Coverage" does not link resources/${name}`)
}

// Counts and versions that are written in more than one place.
function expectMatch(label, text, pattern, wanted) {
  const found = text.match(pattern)
  if (!found) problems.push(`${label}: nothing matches ${pattern}`)
  else if (String(found[1]) !== String(wanted)) problems.push(`${label}: says ${found[1]}, expected ${wanted}`)
}
const market = JSON.parse(readText(join(root, '.claude-plugin/marketplace.json')))
const listed = market.plugins.find((plugin) => plugin.name === SKILL_NAME)
if (!listed) {
  problems.push(`marketplace.json has no ${SKILL_NAME} entry`)
} else {
  const readme = readText(join(skill, 'README.md'))
  expectMatch('README.md resource count', readme, /^(\d+) resource files\.$/m, resources.length)
  expectMatch('README.md version line', readme, /^Version (\S+)\. \d+ resources\.$/m, listed.version)
  expectMatch('README.md version line count', readme, /^Version \S+\. (\d+) resources\.$/m, resources.length)
  if (listed.metadata?.resource_files !== resources.length) {
    problems.push(`marketplace.json says ${listed.metadata?.resource_files} resource files, found ${resources.length}`)
  }

  // The toolchain the samples are compiled on is named in five places.
  const checker = readText(join(reviews, 'checks/check-rust-snippets.mjs'))
  const pinned = checker.match(/^const DEFAULT_TOOLCHAIN = '([^']+)'$/m)?.[1]
  if (!pinned) problems.push('check-rust-snippets.mjs has no DEFAULT_TOOLCHAIN')
  const workflow = readText(join(root, '.github/workflows/validate.yml'))
  const job = workflow.slice(workflow.indexOf(`\n  ${SKILL_NAME}:`))
  expectMatch('validate.yml RUST_TOOLCHAIN', job, /RUST_TOOLCHAIN: (\S+)/, pinned)
  expectMatch('README.md toolchain', readme, /on Rust (\d+\.\d+\.\d+)/, pinned)
  expectMatch('marketplace.json toolchain', listed.metadata?.verified_against ?? '', /on Rust (\d+\.\d+\.\d+)/, pinned)
  expectMatch('SOURCES.md Versions table', readText(join(skill, 'SOURCES.md')), /^\| `rustc` \| (\d+\.\d+\.\d+)/m, pinned)
}

// Every skill in the repository has one row in the root README, and no row is left over.
const skillNames = readdirSync(join(root, 'skills')).filter((name) => existsSync(join(root, 'skills', name, 'SKILL.md')))
const skillCount = skillNames.length
const rootReadme = readText(join(root, 'README.md'))
const rows = [...rootReadme.matchAll(/^\| \[[^\]]+\]\(\.\/skills\/([^/)]+)\/\) \|/gm)].map(([, name]) => name)
for (const name of skillNames) {
  const count = rows.filter((row) => row === name).length
  if (count !== 1) problems.push(`root README has ${count} rows for ${name}, expected 1`)
}
for (const row of rows) if (!skillNames.includes(row)) problems.push(`root README lists ${row}, which is not in skills/`)

console.log(`${files.length} files, ${links} relative links, ${resources.length} resource files, ${skillCount} skills in the repository`)
if (problems.length) {
  console.error(`\n${problems.length} problems:\n${problems.join('\n')}`)
  process.exit(1)
}
console.log('Structure checks pass.')
