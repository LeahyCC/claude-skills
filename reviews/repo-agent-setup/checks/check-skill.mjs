// Checks the repo-agent-setup skill without a model run:
// - runs the block-migrations hook from enforcement.md against cases that
//   must block and cases that must pass, including bad input, which must
//   not exit 0 (the hook relies on onFailure: "block" to fail closed)
// - parses every ```json block in the skill
// - checks that relative links resolve and that the README resource count
//   matches the files on disk
//
//   node reviews/repo-agent-setup/checks/check-skill.mjs

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '../../../..')
const skill = join(root, 'skills/repo-agent-setup')
let failures = 0
const check = (ok, label) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}`)
  if (!ok) failures++
}

function markdownFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return markdownFiles(p)
    return p.endsWith('.md') ? [p] : []
  })
}

const files = markdownFiles(skill).map((p) => ({ path: p, text: readFileSync(p, 'utf8').replace(/\r\n/g, '\n') }))
const blocks = (lang) =>
  files.flatMap((f) => [...f.text.matchAll(new RegExp('```' + lang + '\\n([\\s\\S]*?)```', 'g'))].map((m) => ({ file: f.path, code: m[1] })))

// The hook. Cases are built from a fake project root so they hold on Windows and POSIX alike.
const hook = blocks('js').find((b) => b.code.startsWith('// .claude/hooks/block-migrations.mjs'))
check(Boolean(hook), 'enforcement.md has the block-migrations.mjs hook')
if (hook) {
  const dir = mkdtempSync(join(tmpdir(), 'repo-agent-setup-'))
  const script = join(dir, 'block-migrations.mjs')
  writeFileSync(script, hook.code)
  const project = join(dir, 'project')
  // A linked worktree has a .git file at its root. CLAUDE_PROJECT_DIR keeps naming the main checkout.
  const worktree = join(project, '.claude', 'worktrees', 'feat')
  mkdirSync(worktree, { recursive: true })
  writeFileSync(join(worktree, '.git'), 'gitdir: elsewhere')
  // A submodule or nested clone, and a migrations/ folder that is itself a repo.
  const nested = join(project, 'vendor', 'sub')
  for (const d of [nested, join(project, 'migrations')]) {
    mkdirSync(d, { recursive: true })
    writeFileSync(join(d, '.git'), 'gitdir: elsewhere')
  }
  const run = (stdin, env = {}) =>
    spawnSync(process.execPath, [script], { input: stdin, env: { ...process.env, CLAUDE_PROJECT_DIR: project, ...env } }).status
  const call = (input) => JSON.stringify({ tool_input: input })
  const cases = [
    ['Edit, absolute path in migrations/', call({ file_path: join(project, 'migrations', '001.sql') }), 2],
    ['Write, relative path in migrations/', call({ file_path: 'migrations/001.sql' }), 2],
    ['NotebookEdit in migrations/', call({ notebook_path: join(project, 'migrations', 'a.ipynb') }), 2],
    ['path that climbs back into migrations/', call({ file_path: join(project, 'src', '..', 'migrations', 'x.sql') }), 2],
    ['Migrations/, the same folder on a case-insensitive disk', call({ file_path: join(project, 'Migrations', '001.sql') }), 2],
    ['migrations/ in a worktree entered mid-session', call({ file_path: join(worktree, 'migrations', '001.sql') }), 2],
    ['src/ in a worktree', call({ file_path: join(worktree, 'src', 'app.ts') }), 0],
    ['migrations/ at the top of a nested repo', call({ file_path: join(nested, 'migrations', '1.sql') }), 2],
    ['migrations/ deeper inside a nested repo', call({ file_path: join(nested, 'src', 'migrations', '1.sql') }), 0],
    ['migrations/ that is itself a repo', call({ file_path: join(project, 'migrations', 'deep', '1.sql') }), 2],
    ['migrations-old/ next to it', call({ file_path: join(project, 'migrations-old', '1.sql') }), 0],
    ['Edit in src/', call({ file_path: join(project, 'src', 'app.ts') }), 0],
    ['nested packages/db/migrations (deny rule /migrations/** does not cover it either)', call({ file_path: join(project, 'packages', 'db', 'migrations', '1.sql') }), 0],
    ['file named migrations.md at the root', call({ file_path: join(project, 'migrations.md') }), 0],
    ['tool call with no path', call({ command: 'ls' }), 0],
  ]
  for (const [label, stdin, want] of cases) {
    const got = run(stdin)
    check(got === want, `hook: ${label} -> exit ${got}, want ${want}`)
  }
  const bad = run('not json')
  check(bad !== 0, `hook: unparseable input -> exit ${bad}, want non-zero so onFailure: "block" blocks`)
  const fromCwd = run(JSON.stringify({ cwd: project, tool_input: { file_path: 'migrations/1.sql' } }), { CLAUDE_PROJECT_DIR: '' })
  check(fromCwd === 2, `hook: no CLAUDE_PROJECT_DIR, falls back to cwd -> exit ${fromCwd}, want 2`)
}

// Every JSON sample parses.
for (const b of blocks('json')) {
  let ok = true
  try {
    JSON.parse(b.code)
  } catch {
    ok = false
  }
  check(ok, `json block parses in ${relative(root, b.file)}`)
}

// Relative links resolve.
for (const f of files) {
  for (const [, target] of f.text.matchAll(/\]\((\.{1,2}\/[^)#\s]+|[A-Z]+\.md)(#[^)]*)?\)/g)) {
    check(existsSync(join(dirname(f.path), target)), `link ${target} in ${relative(root, f.path)}`)
  }
}

// README resource count matches the files on disk.
const readme = files.find((f) => f.path.endsWith('README.md')).text
const said = Number(readme.match(/(\d+) resource files/)?.[1])
const actual = readdirSync(join(skill, 'resources')).filter((n) => n.endsWith('.md')).length
check(said === actual, `README says ${said} resource files, found ${actual}`)

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll repo-agent-setup checks pass.')
process.exit(failures ? 1 : 0)
