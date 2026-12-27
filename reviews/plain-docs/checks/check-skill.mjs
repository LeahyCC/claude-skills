// Runs skills/plain-docs/scripts/check-trim.mjs on small cases that must fail
// and must pass, then on the skill's own worked example, whose word counts
// have to match the ones printed in the docs.
//
//   node reviews/plain-docs/checks/check-skill.mjs

import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../../../..')
const skill = join(root, 'skills/plain-docs')
const script = join(skill, 'scripts/check-trim.mjs')
const work = mkdtempSync(join(tmpdir(), 'plain-docs-'))
const failures = []

function run(before, after) {
  const files = [join(work, 'before.md'), join(work, 'after.md')]
  writeFileSync(files[0], before)
  writeFileSync(files[1], after)
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...files], { encoding: 'utf8' })
  return { status, out: stdout + stderr }
}

const js = (code) => `\`\`\`js\n${code}\n\`\`\`\n`

// [name, before, after, exit code, text the output must hold]
const cases = [
  ['only cuts', 'It is robust. Wait 30 seconds.\n', 'Wait 30 seconds.\n', 0, 'No new numbers'],
  ['changed number', 'Wait 30 seconds.\n', 'Wait 60 seconds.\n', 1, 'new or changed number: 60s'],
  ['changed unit', 'The limit is 5 MB.\n', 'The limit is 5 GB.\n', 1, 'new or changed number: 5GB'],
  ['same number, other spelling', 'Waits 30 seconds for 1,000 rows, three times.\n', 'Waits 30 s for 1000 rows, 3 times.\n', 0, 'No new numbers'],
  ['changed version', 'Needs v5.0.1.\n', 'Needs v5.1.0.\n', 1, 'new or changed number: v5.1.0'],
  ['renumbered steps', '1. Go.\n2. Wait.\n3. Stop.\n', '1. Go.\n2. Stop.\n', 0, 'No new numbers'],
  ['number swapped for one used elsewhere', 'Retry after 30 ms. Stop after 60 ms.\n', 'Retry after 60 ms. Stop after 60 ms.\n', 0, 'used more often than before: 60ms (1 -> 2)'],
  ['cut number is listed', 'It has 12 parts. Run it.\n', 'Run it.\n', 0, 'GONE  number: 12'],
  ['edited code', `Run:\n\n${js('start(1)')}`, `Run:\n\n${js('start(2)')}`, 1, 'new or changed code block: start(2)'],
  ['edited code on CRLF', `Run:\r\n\r\n\`\`\`js\r\nstart(1)\r\n\`\`\`\r\n`, `Run:\n\n${js('start(1)')}`, 0, 'No new numbers'],
  ['new picture is for a person', 'Jobs go to a queue, then a worker.\n', '```\nqueue -> worker\n```\n', 0, 'LOOK  new or changed picture'],
  ['new inline code', 'Set the token.\n', 'Set `API_TOKEN`.\n', 1, 'new inline code: API_TOKEN'],
  ['word put in backticks', 'Set API_TOKEN first.\n', 'Set `API_TOKEN`.\n', 0, 'No new numbers'],
  ['changed link', 'See [docs](https://a.example/x).\n', 'See [docs](https://a.example/y).\n', 1, 'new outside link: https://a.example/y'],
  ['link replaces a repeat', 'Install it by hand with care.\n', 'See [install](./install.md).\n', 0, 'new link inside the docs'],
  ['lost warning', 'Never run this on production. It is fast.\n', 'It is fast.\n', 0, 'cut or reworded: Never run this on production.'],
  ['empty original', '', 'Hello.\n', 2, 'nothing to compare'],
]
for (const [name, before, after, status, text] of cases) {
  const got = run(before, after)
  if (got.status !== status || !got.out.includes(text)) {
    failures.push(`${name}: wanted exit ${status} and "${text}", got exit ${got.status}\n${got.out}`)
  }
}

const examples = readFileSync(join(skill, 'resources/examples.md'), 'utf8').replace(/\r\n/g, '\n')
function quoted(heading) {
  const section = examples.split(new RegExp(`^## ${heading}.*\\n`, 'm'))[1]?.split(/^## /m)[0] ?? ''
  return section.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, '')).join('\n')
}
const example = run(quoted('Before'), quoted('After'))
const counts = example.out.match(/Words: (\d+) -> (\d+)/)
if (example.status !== 0 || !counts) failures.push(`the worked example does not pass:\n${example.out}`)
else {
  const [, before, after] = counts
  const claims = [
    ['resources/examples.md', `## Before (${before} words)`],
    ['resources/examples.md', `## After (${after} words)`],
    ['resources/examples.md', `words    ${before} -> ${after}`],
    ['README.md', `from ${before} words to ${after}`],
    ['SOURCES.md', `(${before} words to ${after}, facts kept)`],
  ]
  for (const [file, claim] of claims) {
    if (!readFileSync(join(skill, file), 'utf8').includes(claim)) failures.push(`${file} should say "${claim}"`)
  }
}

rmSync(work, { recursive: true, force: true })
if (failures.length) {
  console.error(`${failures.length} problems:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`${cases.length} cases behave, and the worked example passes with the counts the docs print.`)
