# Linting, tuned balanced

A linter can catch the mechanical half of readability (a bare literal, an unused variable, depth past a ceiling) so human review can spend itself on whether the name is true. Tuned wrong, the same linter produces warning fatigue and gets switched off. This file is the balanced tuning: loud about meaning, quiet about most of the exempt cases in [magic-numbers.md](./magic-numbers.md). The ones it still flags are listed under the config.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- `no-magic-numbers`, balanced
- Companion rules
- Adopting in an existing codebase
- What no linter catches
- Checklist

## `no-magic-numbers`, balanced

ESLint's core `no-magic-numbers` (frozen, not deprecated) with the options that make it match this skill instead of fighting it. For TypeScript, `@typescript-eslint/no-magic-numbers` is an extension rule that replaces the core one, so turn the core rule off when you use it. Both rules list `ignoreEnums`, `ignoreNumericLiteralTypes`, `ignoreReadonlyClassProperties` and `ignoreTypeIndexes`, all `false` by default. Every option below is off by default, which is why the config sets them.

```js
// eslint.config.mjs (flat config)
import tseslint from 'typescript-eslint'

export default [
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    ignores: ['**/*.{test,spec}.*', '**/__tests__/**', '**/fixtures/**'], // tests are exempt: match your own folders
    languageOptions: { parser: tseslint.parser },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      'no-magic-numbers': 'off',     // the TS extension rule replaces the core one
      '@typescript-eslint/no-magic-numbers': ['warn', {
        ignore: [0, 1, -1],          // identity values
        ignoreArrayIndexes: true,    // arr[0], arr[1]
        ignoreDefaultValues: true,   // function f(retries = 3) — the signature labels it
        ignoreClassFieldInitialValues: true, // class field = 5000: the field name labels it
        ignoreReadonlyClassProperties: true, // TS: the line above does not cover readonly fields
        enforceConst: true,          // const x = 5 ok, let x = 5 flags: tuning should be const
        detectObjects: false,        // { timeoutMs: 5000 } — the property name labels it
        ignoreEnums: true,           // TS: enum members are named by definition
        ignoreNumericLiteralTypes: true,
        ignoreTypeIndexes: true,
      }],
    },
  },
]
```

(For plain JS, the same options minus the TS-only ones, under `no-magic-numbers`, with no plugin or parser. On TypeScript 7, typescript-eslint stops with an error unless TypeScript 6 is installed next to it: see [typescript-safety](../../typescript-safety/resources/linting.md).)

Why these settings, option by option:

- **`warn`, not `error`, on adoption.** See "Adopting" below. Promote per-directory once clean; a rule that blocks CI on day one in a legacy tree gets disabled, not obeyed.
- **`enforceConst: true` adds `let`.** The rule always allows `const SESSION_TIMEOUT_MS = 180_000` (the definition) and always flags a literal in a bare expression, which is the float this skill targets. This option also flags `let timeoutMs = 5000`.
- **`detectObjects: false` keeps the labelled-property exemption.** `{ timeoutMs: 5000 }` is already self-documenting; flagging it trains people to add pointless constants.
- **`ignore: [0, 1, -1]` and `ignoreArrayIndexes`** keep identity values and indexing quiet.

Known limits, stated honestly: the rule cannot judge whether a name is true, and it flags these, which a human would pass:

- A one-off literal in a formula (`width / 2`).
- The parts of a computed constant (`const MAX_UPLOAD_BYTES = 10 * 1024 * 1024`). If you have many, add the unit factors you use (`60`, `1000`, `1024`) to `ignore`. That quiets the factors only: any other number (`10` here, `24` in `24 * 60 * 60 * 1000`) is still flagged, so disable that line with a reason. The cost is that a bare `sleep(1000)` then passes too.
- Numbers in an array literal (`[5, 10, 25]`).
- `const PORT = 22 as const`. Drop the `as const`: a `const` number already has the literal type `22`. Keep it, and disable the line, if a copy has to stay `22`: without it, `{ port: PORT }` and `let port = PORT` widen to `number`.
- A literal explained by a unit-and-why comment. The rule does not read comments, so put that text after the `--` of the disable.

Inline-disable the rest one at a time with the reason on the same line (`// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- halving finds the centre`), never with a file-level disable.

Other ecosystems, same shape: Biome has `noMagicNumbers`, with a fixed exemption list and no options; Ruff has `PLR2004` for Python, which only looks at comparisons, so `if retries > 5` is flagged and `time.sleep(250)` is not; SonarSource rule S109 ("Magic numbers should not be used") covers Java, C#, JavaScript and TypeScript, not Python; `clippy::unreadable_literal` (pedantic) in Rust, which flags long literals without digit separators, so it checks how a number reads, not whether it is named, and naming is still done with a const. In .NET, use S109 from the `SonarAnalyzer.CSharp` package and turn it on by hand (`dotnet_diagnostic.S109.severity = warning` in `.editorconfig`), because StyleCop.Analyzers and the built-in Roslyn rules have no magic-number rule. The concept ports; the exemption list must be re-expressed in each tool's options, where it has any.

## Companion rules

Each is an ESLint core (or typescript-eslint) rule; all start at `warn`:

| Rule | Balanced setting | Catches |
| --- | --- | --- |
| `complexity` | `['warn', 10]` | Conditions a reader cannot hold — the lint echo of [nesting-and-conditionals.md](./nesting-and-conditionals.md) |
| `max-depth` | `['warn', 3]` | Nesting past the guard-clause point |
| `max-lines-per-function` | `['warn', { max: 80, skipBlankLines: true, skipComments: true }]` | A prompt to look for a nameable section — a smell trigger, not a cap to chop to ([functions.md](./functions.md)) |
| `max-params` | `['warn', 3]` | Four or more parameters. The third is left to review ([functions.md](./functions.md)) |
| `@typescript-eslint/no-unused-vars` | `error` is safe here (it is in the `recommended` preset) | The mechanical half of dead code |
| `no-warning-comments` | off by default; `['warn', { terms: ['fixme'], location: 'anywhere' }]` to keep `FIXME`s out | Every `FIXME`, with or without an issue ref. It ignores TODOs, so a bare `// TODO fix` is still caught in review |

The numbers above are this skill's tuning. ESLint's own defaults are `complexity` 20, `max-depth` 4, `max-lines-per-function` 50 (blank lines and comments counted) and `max-params` 3. Use the `max` option name: `maximum` is deprecated on `complexity`, `max-depth` and `max-params`. Biome's equivalents are `noExcessiveCognitiveComplexity`, `noExcessiveLinesPerFunction`, `useMaxParams` and, still in nursery, `noExcessiveNestedBlocks`.

Set `max-*` thresholds to prompt a look, then defend deliberate exceptions inline (`// eslint-disable-next-line max-lines-per-function -- generated parser table`). A number in this table is itself a magic number until its comment says why — that is deliberate, and the comment is the point.

## Adopting in an existing codebase

1. Turn the rules on at `warn` for one directory — the one under active work.
2. Fix forward: new and touched code goes clean; do not mass-rewrite untouched files to satisfy the linter. Mass rewrites bury behaviour changes in formatting diffs and burn review attention.
3. When a directory reaches zero warnings, promote its rules to `error` in that directory's config block so it cannot regress.
4. Track the remaining count. A falling count with `error` gates on clean directories beats a big-bang cleanup that never lands.

## What no linter catches

- Whether a name lies (`isValid` holding an error string) — [naming.md](./naming.md).
- Whether a comment restates, apologises, or has gone stale — [comments-and-dead-code.md](./comments-and-dead-code.md).
- Whether a constant's name states its unit, or merely its value (`TIMEOUT_180000`) — [magic-numbers.md](./magic-numbers.md).
- Whether a 30-line function still does two things.

Lint is the floor. The checklist in [SKILL.md](../SKILL.md) is the review.

## Checklist

- [ ] `no-magic-numbers` (or S109 equivalent) runs with `[0, 1, -1]`, array indexes, defaults, enums, and labelled objects exempt, `enforceConst` on
- [ ] New rules start at `warn`, promote to `error` per clean directory
- [ ] Inline disables are per-line, with the reason on the same line
- [ ] `complexity`, `max-depth`, `max-lines-per-function`, `max-params` act as smell triggers, not chop targets
- [ ] Review still checks the things on the "no linter catches" list
