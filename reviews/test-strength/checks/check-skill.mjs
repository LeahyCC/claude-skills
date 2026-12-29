// Builds a project from the `file=` code blocks in skills/test-strength,
// type-checks it, runs the tests, then runs Stryker once per test file and
// compares what each one catches with the numbers printed in the skill.
// Then reproduces the false survivors the skill warns about.
// Also checks links, anchors and the resource count.
//
//   node reviews/test-strength/checks/check-skill.mjs
//   SHOW_MISSED=1 node ...   also lists every planted bug a test missed
//
// Needs network (npm install into a temp folder). Takes a minute or two.

import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../../../..')
const skill = join(root, 'skills/test-strength')

// Keep in step with the versions named in skills/test-strength/SOURCES.md.
const stack = {
  '@fast-check/vitest': '0.6.2',
  '@stryker-mutator/core': '10.3.0',
  '@stryker-mutator/vitest-runner': '10.3.0',
  '@types/node': '22',
  '@vitest/coverage-v8': '5.1.2',
  'fast-check': '5.0.1',
  typescript: '7.1.2',
  vitest: '5.1.2',
}

const failures = []
const work = mkdtempSync(join(tmpdir(), 'test-strength-'))
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const plain = (text) => text.replace(/\u001b\[[0-9;]*m/g, '')

function run(command, args, env = {}) {
  return new Promise((done) => {
    // npx is npx.cmd on Windows, which Node only starts through a shell.
    const shell = process.platform === 'win32'
    execFile(command, args, { cwd: work, shell, env: { ...process.env, ...env }, maxBuffer: 2 ** 26 }, (err, stdout, stderr) =>
      done({ ok: !err, out: plain(stdout + stderr) }),
    )
  })
}

// ---- Docs: links, anchors, counts, code blocks ----
const resources = readdirSync(join(skill, 'resources')).map((name) => join(skill, 'resources', name))
const pages = [...['SKILL.md', 'README.md', 'SOURCES.md'].map((name) => join(skill, name)), ...resources]
const withoutCode = (text) => text.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '')
const anchors = (path) =>
  new Set(
    [...withoutCode(read(path)).matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
      heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/ /g, '-'),
    ),
  )

const files = new Map()
for (const page of pages) {
  const where = relative(root, page)
  for (const [, target, anchor] of withoutCode(read(page)).replace(/`[^`]*`/g, '').matchAll(/\]\(([^)#\s]*)(?:#([^)\s]+))?\)/g)) {
    if (/^[a-z]+:/i.test(target)) continue
    const path = target ? resolve(dirname(page), target) : page
    if (!existsSync(path)) failures.push(`${where}: broken link ${target}`)
    else if (anchor && path.endsWith('.md') && !anchors(path).has(anchor)) failures.push(`${where}: no heading for #${anchor}`)
  }
  for (const [, name, code] of read(page).matchAll(/^```(?:ts|json) file=(\S+)\n([\s\S]*?)^```/gm)) {
    if (files.has(name)) failures.push(`${where}: ${name} is defined twice`)
    files.set(name, code)
  }
}
if (!read(join(skill, 'README.md')).includes(`${resources.length} resource files`)) {
  failures.push(`README.md should say ${resources.length} resource files`)
}

// ---- The project ----
for (const [name, code] of files) {
  mkdirSync(dirname(join(work, name)), { recursive: true })
  writeFileSync(join(work, name), code)
}
// Two versions of the unawaited test: the rule broken, and the await added.
const unawaited = files.get('src/order.unawaited.test.ts') ?? ''
writeFileSync(join(work, 'src/broken-rule.test.ts'), unawaited.replace("toBe('paid')", "toBe('shipped')"))
writeFileSync(
  join(work, 'src/awaited.test.ts'),
  unawaited.replace('() => {\n  fc.assert', 'async () => {\n  await fc.assert'),
)
writeFileSync(join(work, 'package.json'), JSON.stringify({ private: true, type: 'module', devDependencies: stack }))
writeFileSync(join(work, 'vitest.bare.config.ts'), 'export default {}\n')
writeFileSync(
  join(work, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {
      target: 'es2024', module: 'preserve', moduleResolution: 'bundler', strict: true, noUncheckedIndexedAccess: true,
      verbatimModuleSyntax: true, noEmit: true, skipLibCheck: true, types: ['node'],
    },
    include: ['src', 'test', 'vitest.config.ts'],
  }),
)
const install = await run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund', '--silent'])
if (!install.ok) {
  console.error(`npm install failed in ${work}\n${install.out}`)
  process.exit(1)
}
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'

// ---- What each test file catches ----
const base = JSON.parse(files.get('stryker.config.json') ?? '{}')
async function stryker(id, config, flags = []) {
  const report = join('out', `${id}.json`)
  writeFileSync(
    join(work, `${id}.stryker.json`),
    JSON.stringify({
      ...base,
      ...config,
      reporters: ['json'],
      jsonReporter: { fileName: report.replaceAll('\\', '/') },
      concurrency: 2,
      tempDirName: `.tmp-${id}`,
      // Runs share a folder, so none may copy another's sandbox.
      ignorePatterns: ['.tmp-*', 'out', '*.stryker.json'],
    }),
  )
  const { out } = await run(npx, ['stryker', 'run', `${id}.stryker.json`, ...flags])
  if (!existsSync(join(work, report))) {
    failures.push(`${id}: Stryker wrote no report\n${out.slice(-1500)}`)
    return undefined
  }
  return Object.values(JSON.parse(read(join(work, report))).files).flatMap((f) => f.mutants)
}

async function caught(test, { bare = false } = {}) {
  const mutants = await stryker(`${test.replace(/\W/g, '-')}${bare ? '-bare' : ''}`, {
    testFiles: [`src/${test}`],
    vitest: { configFile: bare ? 'vitest.bare.config.ts' : 'vitest.config.ts' },
  })
  if (!mutants) return undefined
  const missed = mutants.filter((m) => !['Killed', 'Timeout'].includes(m.status))
  return { killed: mutants.length - missed.length, total: mutants.length, missed }
}

// ---- Survivors that are not real ----
// `codes` runs while the file loads. The strong test catches every change to it.
const codesTest = (more) => `import { expect, test } from 'vitest'
import { allowed } from '../src/codes'
test('codes', () => { expect(allowed('A')).toBe(true); ${more} })
`
const strong = "expect(allowed('B')).toBe(true); expect(allowed('')).toBe(false)"
const fixtures = {
  'src/codes.ts': "const codes = ['A', 'B']\nexport const allowed = (code: string): boolean => codes.includes(code)\n",
  'probe/codes.test.ts': codesTest(strong),
  'probe/max.test.ts': `import { expect, test } from 'vitest'
import { max } from '../src/max'
test('max', () => { expect([max(4, 3), max(3, 4)]).toEqual([4, 4]) })
`,
  'src/price.ts': `import { createServer } from 'node:http'
export const app = createServer((req, res) => { res.end(Number(req.url?.slice(1)) > 10 ? '90' : '100') })
if (process.argv[2] === 'listen') app.listen(0, () => { process.stdout.write(JSON.stringify(app.address())) })
`,
  'probe/price.test.ts': `import { spawn } from 'node:child_process'
import { expect, test } from 'vitest'
test('price', async () => {
  const server = spawn(process.execPath, ['--experimental-strip-types', 'src/price.ts', 'listen'])
  try {
    const { port } = await new Promise<{ port: number }>((done) => { server.stdout.once('data', (text) => { done(JSON.parse(String(text))) }) })
    const price = async (count: number) => (await fetch(\`http://localhost:\${port}/\${count}\`)).text()
    expect([await price(10), await price(11)]).toEqual(['100', '90'])
  } finally { server.kill() }
})
`,
}
for (const [name, code] of Object.entries(fixtures)) {
  mkdirSync(dirname(join(work, name)), { recursive: true })
  writeFileSync(join(work, name), code)
}
const statuses = (mutants) => [...new Set(mutants?.map((m) => m.status))].sort().join()
const codesOnLoad = (mutants) => statuses(mutants?.filter((m) => m.static))
const expectStatuses = (what, got, want) => {
  if (got !== want) failures.push(`${what}: the skill expects ${want}, Stryker says ${got}`)
}

async function falseSurvivors() {
  const codes = { mutate: ['src/codes.ts'], vitest: { configFile: 'vitest.bare.config.ts' } }
  expectStatuses('load-time code, no testFiles', codesOnLoad(await stryker('codes', codes)), 'Killed')
  expectStatuses('load-time code with testFiles', codesOnLoad(await stryker('codes-files', { ...codes, testFiles: ['probe/codes.test.ts'] })), 'Survived')

  const incremental = { ...codes, incremental: true, incrementalFile: 'out/codes-incremental.json' }
  writeFileSync(join(work, 'probe/codes.test.ts'), codesTest(''))
  await stryker('codes-weak', incremental)
  writeFileSync(join(work, 'probe/codes.test.ts'), codesTest(strong))
  if (!codesOnLoad(await stryker('codes-stale', incremental)).includes('Survived')) failures.push('an incremental run should keep an old load-time survivor')
  expectStatuses('incremental with --force', codesOnLoad(await stryker('codes-force', incremental, ['--force'])), 'Killed')
}

async function otherProcess() {
  const price = { mutate: ['src/price.ts:2-2'], testFiles: ['probe/price.test.ts'], vitest: { configFile: 'vitest.bare.config.ts', related: false } }
  expectStatuses('a server in another process', statuses(await stryker('price', price)), 'Survived')
  const command = { mutate: price.mutate, testRunner: 'command', commandRunner: { command: 'npx vitest run probe/price.test.ts --config vitest.bare.config.ts' } }
  if (!statuses(await stryker('price-command', command)).includes('Killed')) failures.push('the command runner should reach a server in another process')
}

async function disableComment() {
  const ignored = (await stryker('max', { mutate: ['src/max.ts'] }))?.filter((m) => m.status === 'Ignored').map((m) => m.replacement).sort().join()
  expectStatuses('the disable comment in max.ts ignores', ignored, 'a <= b,a >= b')
}

async function pool(jobs, size) {
  const queue = [...jobs]
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await queue.shift()() }))
}

const table = [...read(join(skill, 'SKILL.md')).matchAll(/^\|.*\| `(order\.\w+\.test\.ts)` \| \**(\d+)\** \|$/gm)]
if (table.length !== 6) failures.push(`SKILL.md: expected 6 rows of results, found ${table.length}`)
const properties = read(join(skill, 'resources/properties.md'))
const results = new Map()

function claim(test, killed, options) {
  return async () => {
    const got = await caught(test, options)
    if (!got) return
    if (process.env.SHOW_MISSED) for (const m of got.missed) console.log(test, m.status, `line ${m.location.start.line}`, m.mutatorName, m.replacement)
    results.set(`${test}${options?.bare ? ' (no setup file)' : ''}`, `${got.killed} of ${got.total}`)
    if (got.total !== 71) failures.push(`${test}: the skill says 71 planted bugs, Stryker made ${got.total}`)
    if (got.killed !== killed) failures.push(`${test}: the skill says ${killed} caught, Stryker says ${got.killed}`)
    if (test === 'order.table.test.ts' && got.missed.some((m) => m.mutatorName !== 'StringLiteral')) {
      failures.push('order.table.test.ts: the skill says only error texts are missed, and that is no longer true')
    }
  }
}

const good = [...files.keys()].filter((f) => f.endsWith('.test.ts'))
const jobs = [
  async () => {
    const { ok, out } = await run(npx, ['tsc', '-p', '.', '--pretty', 'false'])
    if (!ok) failures.push(`type errors:\n${out}`)
  },
  async () => {
    const { ok, out } = await run(npx, ['vitest', 'run', ...good])
    if (!ok) failures.push(`tests that should pass:\n${out.slice(0, 3000)}`)
  },
  async () => {
    const { ok, out } = await run(npx, ['vitest', 'run', 'src/broken-rule.test.ts'])
    if (ok || !/1 passed/.test(out) || !/Unhandled Rejection/.test(out)) {
      failures.push(`an unawaited broken rule should pass as a test and fail the run:\n${out.slice(0, 2000)}`)
    }
  },
  async () => {
    const { out } = await run(npx, ['vitest', 'run', 'src/order.happy.test.ts', '--coverage', '--coverage.include=src/order.ts', '--coverage.reporter=text-summary'])
    if (!/Lines\s*:\s*100%/.test(out)) failures.push(`the happy paths should reach 100% line coverage:\n${out}`)
  },
  ...table.map(([, test, killed]) => claim(test, Number(killed))),
  claim('order.prop.test.ts', Number(properties.match(/the same file catches (\d+) of 71/)?.[1])),
  claim('awaited.test.ts', Number(properties.match(/the same test catches (\d+)\./)?.[1])),
  claim('order.prop.test.ts', 0, { bare: true }),
  falseSurvivors,
  otherProcess,
  disableComment,
]
await pool(jobs, Math.max(2, Math.min(5, Math.floor(availableParallelism() / 2))))

for (const [test, result] of results) console.log(`${result.padEnd(9)} ${test}`)
if (failures.length) {
  console.error(`\n${failures.length} problems (project in ${work}):\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`${files.size} files from the docs type-check, the tests behave as described, and every count matches.`)
