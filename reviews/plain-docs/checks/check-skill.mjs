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

// The whole output when nothing is found, apart from the word count.
const QUIET = /^Words: .+\nNo new numbers, code or outside links\.\n$/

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
  // Trims that change a fact. An earlier version gave no FAIL and no LOOK for
  // any of them, except the UTF-16 file, which it misread.
  ['unit in words', 'Send 100 requests per second.\n', 'Send 100 requests per minute.\n', 0, 'LOOK  words the original does not use: minute'],
  ['weeks to months', 'Keys last 3 weeks.\n', 'Keys last 3 months.\n', 1, 'new or changed number: 3mo'],
  ['hyphen before the unit', 'Set a 5-minute timeout.\n', 'Set a 5-hour timeout.\n', 1, 'new or changed number: 5h'],
  ['10k to 10M', 'It holds 10k rows.\n', 'It holds 10M rows.\n', 1, 'new or changed number: 10000000'],
  ['million to billion', 'It holds 1 million rows.\n', 'It holds 1 billion rows.\n', 1, 'new or changed number: 1000000000'],
  ['am to pm', 'It runs at 2 am.\n', 'It runs at 2 pm.\n', 1, 'new or changed number: 2pm'],
  ['minus sign dropped', 'Store at -5 degrees.\n', 'Store at 5 degrees.\n', 1, 'new or changed number: 5'],
  ['no leading zero', 'Set opacity to .5 here.\n', 'Set opacity to .25 here.\n', 1, 'new or changed number: .25'],
  ['end of a range', 'Depth runs -1..1 there.\n', 'Depth runs -1..2 there.\n', 1, 'new or changed number: 2'],
  ['prerelease', 'Needs 5.0.0-beta.1 now.\n', 'Needs 5.0.0-rc.1 now.\n', 1, 'new or changed number: 5.0.0-rc.1'],
  ['version inside a name', 'Run it with Python3.\n', 'Run it with Python2.\n', 1, 'name with a number in it: Python2'],
  ['number written as a word', 'It retries three times.\n', 'It retries five times.\n', 1, 'new or changed number: 5'],
  ['twice to three times', 'It runs twice.\n', 'It runs three times.\n', 1, 'new or changed number: 3'],
  ['two numbers trade places', 'Retry after 30 ms. Stop after 60 ms.\n', 'Retry after 60 ms. Stop after 30 ms.\n', 0, 'trade places: 60ms, then 30ms'],
  ['negation dropped', 'This is not safe in production.\n', 'This is safe in production.\n', 0, 'cut or reworded: This is not safe'],
  ['curly negation dropped', 'Don’t restart it by hand.\n', 'Restart it by hand.\n', 0, "cut or reworded: Don't restart"],
  ['negation added', 'You can run it in production.\n', 'You cannot run it in production.\n', 0, 'new or reworded: You cannot run'],
  ['may to will', 'The call may fail.\n', 'The call will fail.\n', 0, 'cut or reworded: The call may fail.'],
  ['at least to at most', 'Use at least 3 nodes.\n', 'Use at most 3 nodes.\n', 0, 'cut or reworded: Use at least'],
  ['greater to less', 'Needs Node >= 20 here.\n', 'Needs Node <= 20 here.\n', 0, 'new or reworded: Needs Node <= 20'],
  ['enabled to disabled', 'Retries are enabled.\n', 'Retries are disabled.\n', 0, 'does not use: disabled'],
  ['numbered step cut', '1. Drain it.\n2. Save it.\n3. Stop it.\n', '1. Drain it.\n2. Stop it.\n', 0, 'numbered steps 3 -> 2'],
  ['link targets trade places', 'See [install](./i.md) and [api](./a.md).\n', 'See [install](./a.md) and [api](./i.md).\n', 1, 'link "install" now goes to ./a.md, not ./i.md'],
  ['reference links trade places', '[install][1], [api][2].\n\n[1]: ./i.md\n[2]: ./a.md\n', '[install][2], [api][1].\n\n[1]: ./i.md\n[2]: ./a.md\n', 1, 'link "install" now goes to ./a.md'],
  ['bare link in brackets', 'Read it (https://a.example/x).\n', 'Read it (https://a.example/y).\n', 1, 'new outside link: https://a.example/y'],
  ['flag cut short', 'Push with `--force-with-lease`.\n', 'Push with `--force`.\n', 1, 'new inline code: --force'],
  ['command lost its flag', 'Run `npm publish --dry-run`.\n', 'Run `npm publish`.\n', 0, 'part of something longer: npm publish'],
  ['indented code', 'Install:\n\n    npm install foo\n\nDone.\n', 'Install:\n\n    npm install bar\n\nDone.\n', 1, 'new or changed code block: npm install bar'],
  ['quoted code', 'Run:\n\n> ~~~js\n> start(a)\n> ~~~\n', 'Run:\n\n> ~~~js\n> start(b)\n> ~~~\n', 1, 'new or changed code block: start(b)'],
  ['code in a fence never closed', 'Run:\n\n~~~js\nstart(a)\n', 'Run:\n\n~~~js\nstart(b)\n', 1, 'new or changed code block: start(b)'],
  ['UTF-16 from Windows PowerShell', Buffer.from('\uFEFFWait 30 seconds. Never stop it.\n', 'utf16le'), 'Wait 30 s.\n', 0, 'cut or reworded: Never stop it.'],
  ['number in underscores', 'Wait _5 minutes_ here.\n', 'Wait _9 minutes_ here.\n', 1, 'new or changed number: 9min'],
  ['number in double underscores', 'Up to __5 GB__ here.\n', 'Up to __8 GB__ here.\n', 1, 'new or changed number: 8GB'],
  ['number in a footnote', 'Go.[^1]\n\n[^1]: Wait 5 minutes.\n', 'Go.[^1]\n\n[^1]: Wait 9 minutes.\n', 1, 'new or changed number: 9min'],
  ['number in a link title', 'See [x](./x.md "5 GB cap").\n', 'See [x](./x.md "8 GB cap").\n', 1, 'new or changed number: 8GB'],
  ['number that starts a wrapped line', 'Wait up to\n30. Then stop.\n', 'Wait up to\n60. Then stop.\n', 1, 'new or changed number: 60'],
  ['power', 'About 10² rows.\n', 'About 10³ rows.\n', 1, 'new or changed number: 103'],
  ['fraction sign', 'Use ½ of it.\n', 'Use ¼ of it.\n', 1, 'new or changed number: 4'],
  ['version cut short', 'Use Python3.12 here.\n', 'Use Python3 here.\n', 1, 'name with a number in it: Python3'],
  ['name cut short', 'Use utf8mb4 here.\n', 'Use utf8 here.\n', 1, 'name with a number in it: utf8'],
  ['name swapped for one used elsewhere', 'Use Python3. Not Python2.\n', 'Use Python2. Not Python2.\n', 0, 'name used more often than before: Python2 (1 -> 2)'],
  ['label title', 'See [a].\n\n[a]: ./a.md "5 GB cap"\n', 'See [a].\n\n[a]: ./a.md "8 GB cap"\n', 1, 'new or changed number: 8GB'],
  ['shortcut links trade places', '[install], [api].\n\n[install]: ./i.md\n[api]: ./a.md\n', '[install], [api].\n\n[install]: ./a.md\n[api]: ./i.md\n', 1, 'link "install" now goes to ./a.md'],
  ['warning in an admonition cut', '!!! warning\n    Be careful.\n\n    Never delete the disk.\n\nBye.\n', '!!! warning\n    Be careful.\n\nBye.\n', 0, 'LOOK  limit or warning cut or reworded: Never delete the disk.'],
  ['neither dropped', 'Neither works.\n', 'Works.\n', 0, 'cut or reworded: Neither works.'],
  ['rarely dropped', 'It rarely fails.\n', 'It fails.\n', 0, 'cut or reworded: It rarely fails.'],

  // Trims that keep the fact and only spell it another way.
  ['words to digits', 'Waits thirty seconds, then one minute, twice.\n', 'Waits 30 s, then 1 min, 2 times.\n', 0, 'No new numbers'],
  ['big number in words', 'It holds 1 million rows and 10k keys.\n', 'It holds 1,000,000 rows and 10,000 keys.\n', 0, 'No new numbers'],
  ['indented code now fenced', 'Install:\n\n    npm install foo\n', '~~~sh\nnpm install foo\n~~~\n', 0, 'No new numbers'],
  ['code moved out of a list', '1. Run:\n\n   ~~~sh\n   up\n   ~~~\n', 'Run:\n\n~~~sh\nup\n~~~\n', 0, 'No new numbers'],
  ['PM in small letters', 'At 5 PM daily.\n', 'At 5 pm daily.\n', 0, QUIET],
  ['both micro signs', 'Takes 5 µs.\n', 'Takes 5 μs.\n', 0, 'No new numbers'],
  ['nested list text is not code', '- Top.\n\n    - Deep.\n\n    More on it.\n', '- Deep.\n', 0, 'No new numbers'],

  // What the script says it cannot see. If one of these starts to be caught,
  // take it off the list in the script.
  ['LIMIT: same words, other order', 'The worker calls the server.\n', 'The server calls the worker.\n', 0, QUIET],
  ['LIMIT: front of a hyphenated word', 'The call is non-blocking.\n', 'The call is blocking.\n', 0, QUIET],
  ['LIMIT: same link text', '[here](./a.md), [here](./b.md)\n', '[here](./b.md), [here](./a.md)\n', 0, QUIET],
  ['LIMIT: steps in a new order', '1. Drain it.\n2. Stop it.\n', '1. Stop it.\n2. Drain it.\n', 0, QUIET],

  ['empty original', '', 'Hello.\n', 2, 'nothing to compare'],
]
for (const [name, before, after, status, text] of cases) {
  const got = run(before, after)
  const found = text instanceof RegExp ? text.test(got.out) : got.out.includes(text)
  if (got.status !== status || !found) {
    failures.push(`${name}: wanted exit ${status} and "${text}", got exit ${got.status}\n${got.out}`)
  }
}

// The skill's own before and after pairs follow its own rule: nothing in the
// After that the Before did not have. Borrowed authority is the one exception,
// because its fix is to go and find a source.
const doc = (file) => readFileSync(join(skill, file), 'utf8').replace(/\r\n/g, '\n')
const readme = doc('README.md').match(/\*\*Before:\*\*\n\n> (.+)\n\n\*\*After:\*\*\n\n> (.+)/)
const pairs = [...doc('resources/cut-and-sound.md').matchAll(/^### (.+)\n\n> Before[^:]*: (.+)\n> After: (.+)/gm)].map((m) => m.slice(1))
const headings = doc('resources/cut-and-sound.md').match(/^### /gm).length
if (!readme) failures.push('README.md: no before and after pair found')
else pairs.push(['README.md', readme[1], readme[2]])
if (pairs.length !== headings + 1) failures.push(`cut-and-sound.md: ${headings} headings but ${pairs.length - 1} before and after pairs`)
for (const [name, before, after] of pairs) {
  if (name === 'Borrowed authority') continue
  const got = run(before, after)
  if (got.status !== 0) failures.push(`the "${name}" pair adds a fact:\n${got.out}`)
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
console.log(`${cases.length} cases behave, ${pairs.length} before and after pairs were read, and the worked example passes with the counts the docs print.`)
