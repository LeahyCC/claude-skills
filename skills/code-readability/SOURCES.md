# Sources

Checked 2026-12-29. When a file changes, update its row here. Check dates live in this file only. Do not copy rules back into [SKILL.md](./SKILL.md).

## Versions

| Package | Version checked | How |
| --- | --- | --- |
| `eslint` | 10.17.0 (2026-12-11, latest; 9.39.5 is the maintenance tag) | `npm view`, rule source and docs at that tag, run 2026-12-29 |
| `typescript-eslint` | 8.79.0 (2026-12-28) | `npm view`, rule source and docs at that tag, run 2026-12-29 |
| `typescript` | 6.0.3 for the linter and samples, 7.1.2 to prove the linter stops | Run 2026-12-29 |
| `@biomejs/biome` | 2.6.12 (2026-12-22) | `biome explain`, configuration schema, run 2026-12-29 |
| Ruff | 0.17.8 (2026-12-17) | `ruff rule PLR2004`, run 2026-12-29 |
| Clippy | 0.1.100 | Run 2026-12-29 |
| `StyleCop.Analyzers`, `SonarAnalyzer.CSharp` | 1.4.47-beta (latest stable is 1.3.180), 10.38.0.16364 | Run on .NET SDK 10.0.403, 2026-12-29 |

## Review record, 2026-12-29

Every sample was run for the first time. What changed:

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| linting.md: the config | FIX | As printed it stopped with "could not find plugin". It now loads the typescript-eslint plugin and parser. Renamed to `.mjs`, because `.js` failed to load in a package with `"type": "commonjs"`. | Run on ESLint 10.17.0 |
| linting.md: `readonly` class fields | FIX | `ignoreClassFieldInitialValues` does not cover them in the typescript-eslint rule, so `readonly retryMs = 250` was flagged. Added `ignoreReadonlyClassProperties`. | Run, [ts-eslint no-magic-numbers](https://typescript-eslint.io/rules/no-magic-numbers) |
| linting.md: tests | FIX | `magic-numbers.md` exempts tests, and the config flagged `toBe(4200)`. Added `ignores` for test files, `__tests__` and `fixtures` folders. | Run |
| linting.md: `files` | FIX | The glob skipped `.jsx`, so ESLint ignored those files. | Run |
| linting.md: `enforceConst` | FIX | The text said it is what flags bare expressions. The rule always does. The option only adds `let` and `var`. | [no-magic-numbers](https://eslint.org/docs/latest/rules/no-magic-numbers), rule source, run |
| linting.md: known limits | FIX | Listed what the config still flags: computed constants, array data, `22 as const`, literals with a unit-and-why comment. The text said const assertions are covered in the typescript-eslint docs. They are not. The old disable example called `24 * 60` an expansion of `MS_PER_DAY`. It is minutes in a day. Adding unit factors to `ignore` still leaves every other number flagged, and dropping `as const` lets a copy widen to `number` (TS2322 on 6.0.3 and 7.1.2). | Run, [rule docs](https://typescript-eslint.io/rules/no-magic-numbers) |
| linting.md: TypeScript 7 | ADD | typescript-eslint 8.79.0 accepts `typescript <6.1.0` and throws on 7.1.2. It works through the TypeScript 6 alias. | Run, [dependency versions](https://typescript-eslint.io/users/dependency-versions) |
| linting.md: S109 | FIX | It is not in Sonar's Python, PHP or Kotlin analyzers. It is in Java, C#, and JavaScript with TypeScript. | [sonar-java](https://github.com/SonarSource/sonar-java), [sonar-dotnet](https://github.com/SonarSource/sonar-dotnet), [SonarJS](https://github.com/SonarSource/SonarJS), [sonar-python](https://github.com/SonarSource/sonar-python) rule files |
| linting.md: StyleCop and Roslyn | FIX | Neither has a magic-number rule. With every StyleCop rule and `AnalysisMode=All` on, two magic numbers in a C# file raised nothing. S109 flagged both, but only once its severity was set by name. | Run, [StyleCop rule docs](https://github.com/DotNetAnalyzers/StyleCopAnalyzers/tree/master/documentation), [.NET rule list](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/quality-rules/) |
| linting.md: Biome, Ruff | ADD | Biome's `noMagicNumbers` takes no options, and `noExcessiveNestedBlocks` (nursery, since 2.6.5) matches `max-depth`. Ruff's `PLR2004` checks comparisons only. | Run, `biome explain`, [PLR2004](https://docs.astral.sh/ruff/rules/magic-value-comparison/) |
| linting.md: `no-warning-comments`, `max-params` | FIX | The `fixme` setting flags every `FIXME`, also one with an issue ref, and never looks at TODOs. `max-params` 3 flags the fourth argument, not the third that functions.md talks about. | Run |
| magic-numbers.md: retry sample | FIX | It slept when `retries > MAX_RETRIES`, so the name said stop and the code went on. Now `<`. | Read |
| SKILL.md: daily timer | FIX | `setTimeout` fires once. A daily job is `setInterval`. | Run |
| comments-and-dead-code.md: unused exports | FIX | `no-unused-vars` does not report them. | Run |
| This file: books | FIX | Fowler's 2nd edition calls it "Replace Magic Literal". Magic Number, Flag Argument and Dead Code are not in its smell list. *Code Complete* covers layout in ch. 31; ch. 18 is table-driven methods. `ignoreClasses` is not an option of the typescript-eslint rule. | [refactoring.com/catalog](https://refactoring.com/catalog/), publisher tables of contents on learning.oreilly.com, run |

## Review record, 2026-12-17

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| magic-numbers.md, magic-strings.md, naming.md, functions.md, nesting-and-conditionals.md, comments-and-dead-code.md | KEEP | Book and Sonar sources, no version claims. | Claim homes below |
| linting.md: `no-magic-numbers` options | REVISE | Core rule is frozen, not deprecated. TS extension rule needs the core rule off. All options default to false. Added `ignoreClassFieldInitialValues`. | [no-magic-numbers](https://eslint.org/docs/latest/rules/no-magic-numbers), [ts-eslint no-magic-numbers](https://typescript-eslint.io/rules/no-magic-numbers) |
| linting.md: companion rules | KEEP, ADD | Rule names and the `max` option still valid. Added ESLint defaults (complexity 20, max-depth 4, max-lines-per-function 50, max-params 3) and the deprecated `maximum` option. | [complexity](https://eslint.org/docs/latest/rules/complexity), [max-depth](https://eslint.org/docs/latest/rules/max-depth), [max-lines-per-function](https://eslint.org/docs/latest/rules/max-lines-per-function), [max-params](https://eslint.org/docs/latest/rules/max-params), [no-warning-comments](https://eslint.org/docs/latest/rules/no-warning-comments) |
| linting.md: `no-unused-vars` | KEEP, ADD | In the typescript-eslint `recommended` preset. | [no-unused-vars](https://typescript-eslint.io/rules/no-unused-vars) |
| linting.md: other ecosystems | REVISE, KEEP | Added Biome rule names. `clippy::unreadable_literal` kept: it is a real lint in the `pedantic` group, "long literal without underscores" (digit grouping), `pre 1.29.0`. Wording now says it checks digit separators, not naming. StyleCop / Roslyn line kept, not re-checked (it was wrong, see 2026-12-29). | [Biome rules](https://biomejs.dev/linter/rules/), [Clippy source, literals/mod.rs](https://github.com/rust-lang/rust-clippy/blob/master/clippy_lints/src/literals/mod.rs), checked 2026-12-17 |
| ESLint releases | KEEP | v10.13.0 to v10.17.0 (Oct to Dec 2026) change none of the rules named. | [ESLint releases](https://github.com/eslint/eslint/releases) |

## By file

| Claim home | Checked against |
| --- | --- |
| [magic-numbers.md](./resources/magic-numbers.md) | Fowler, *Refactoring* (2nd ed., 2018), "Replace Magic Literal" ("Replace Magic Number with Symbolic Constant" in the 1st ed.); Martin, *Clean Code* (2008), ch. 17 (G25: Replace Magic Numbers with Named Constants); SonarSource rule S109 "Magic numbers should not be used"; ESLint `no-magic-numbers` rule page (a literal is allowed in its `const` definition and flagged where it is used). The exemption list (`0`, `1`, `-1`, labelled properties, fixtures, identity math) is the repo's balanced tuning, not quoted from any source. It extends the exemptions those sources already grant (indexing, test data, well-known constants). |
| [magic-strings.md](./resources/magic-strings.md) | Fowler, *Refactoring*: "Replace Magic Literal"; Martin, *Clean Code*, ch. 3 (flag arguments are "ugly", split or name them); TypeScript Handbook, union types and literal types (stringly-typed value -> union member). |
| [naming.md](./resources/naming.md) | Martin, *Clean Code*, ch. 2 (intention-revealing names, avoid disinformation, one word per concept); McConnell, *Code Complete* (2nd ed.), ch. 11 (name length vs scope, boolean naming, units in names for quantities). |
| [functions.md](./resources/functions.md) | Martin, *Clean Code*, ch. 3 (one level of abstraction, few arguments, no flag arguments, command-query separation); Fowler, *Refactoring*: "Extract Function" and its "nameable fragment" motivation. Length thresholds are stated as smell triggers only; no source endorses a universal line cap, and the file says so. |
| [nesting-and-conditionals.md](./resources/nesting-and-conditionals.md) | Fowler, *Refactoring*: "Replace Nested Conditional with Guard Clauses", "Consolidate Conditional Expression", "Decompose Conditional"; Martin, *Clean Code*, ch. 17 (G29: Avoid Negative Conditionals). |
| [comments-and-dead-code.md](./resources/comments-and-dead-code.md) | Martin, *Clean Code*, ch. 4 (good comments: legal, informative "why", clarification of intent, TODO with context; bad comments: redundant, misleading, commented-out code); Fowler, *Refactoring* ("comments as deodorant" — a restating comment signals a name that failed). |
| [linting.md](./resources/linting.md) | ESLint docs: `no-magic-numbers` (options `ignore`, `ignoreArrayIndexes`, `ignoreDefaultValues`, `enforceConst`, `detectObjects`), `complexity`, `max-depth`, `max-lines-per-function`, `max-params`, `no-warning-comments`; typescript-eslint `no-magic-numbers` (adds `ignoreEnums`, `ignoreNumericLiteralTypes`, `ignoreTypeIndexes`, `ignoreReadonlyClassProperties`) and `no-unused-vars`; SonarSource S109 as the cross-language equivalent. |

## Further reading for similar anti-patterns

Ranked for someone extending this skill: start at the top.

1. **Martin Fowler, *Refactoring* (2nd edition) and the online catalogue** (refactoring.com/catalog): the canonical smell list (Long Function, Large Class, Long Parameter List, Temporary Field, Speculative Generality, Primitive Obsession, Data Clumps) with named cures (Replace Magic Literal, Remove Flag Argument, Remove Dead Code). The online catalogue lists the cures only. This is the taxonomy this skill borrows and the best source of "what else".
2. **SonarSource rules** (the rules.sonarsource.com site is gone; read them inside SonarQube, or as `S109.json` and `S109.html` style files in the analyzer repos linked above): S109 (magic numbers), S3776 (cognitive complexity), S107 (too many parameters), S1067 (too many conditional operators), S125 (commented-out code), S1135 (TODOs). Free, per-language, each with compliant/non-compliant samples; the closest thing to a machine-checkable anti-pattern library.
3. **Robert C. Martin, *Clean Code*, ch. 17 smell list (G1–G36, F1–F4)** — the checklist style this repo's skills imitate; G25 is the magic-number rule.
4. **eslint.org rules index + typescript-eslint rules** — every rule is a codified anti-pattern with a rationale and autofix notes; the `complexity` / `max-*` family covers shape, `no-lonely-if`, `no-nested-ternary`, `prefer-const` cover local readability.
5. **Google style guides** (google.github.io/styleguide: Java, C++, Python, TypeScript) — opinionated, public, and diff-tested at scale; useful second opinions on naming, comments, and when a constant is required.
6. **McConnell, *Code Complete* ch. 7, 11, 31**: the empirical backing (routine length studies, naming data, and layout) for when a reviewer asks "says who".
7. **Refactoring Guru (refactoring.guru/refactoring/smells)** — the Fowler taxonomy retold with friendlier visuals; good first link to hand a teammate, not a primary source.

Note on authority: no primary standard mandates naming constants — this is convergent practice across the sources above, plus each tool vendor's shipped rule. This skill states its exemptions explicitly so a team can argue with the tuning, not with each other's taste.

## How the samples were checked

`node reviews/code-readability/checks/check-magic-numbers.mjs` encodes the FAIL/PASS pairs in [magic-numbers.md](./resources/magic-numbers.md) as runnable cases: FAIL = a bare literal carrying time/retries/a threshold in an expression; PASS = the same value named, labelled by a property, carrying a unit-and-why comment, or exempt (`0`, `1`, `-1`, identity math). It also verifies every relative link in the skill resolves. It is a heuristic spec of the rule, not a linter. Real enforcement is the ESLint config in [linting.md](./resources/linting.md). CI does not compile the other samples or run the ESLint config, because that needs packages. Both were run by hand on 2026-12-29, in a scratch project outside the repo:

| Check | Result |
| --- | --- |
| 5 FAIL cases flagged, 7 PASS cases clean, 71 links checked | Pass, 2026-12-29 |
| linting.md config on ESLint 10.17.0 with typescript-eslint 8.79.0 | Loads. Flags all 5 FAIL cases. Passes 5 of 7 PASS cases. The other 2 (`width / 2` and the unit-and-why comment) are the known limits in linting.md. |
| The same config on `.js`, `.jsx`, `.ts` and `.tsx` files, and on `.test`, `.spec`, `__tests__` and `fixtures` paths | Flags a bare `4200` in the first four, skips the rest. A file named `fixtures.ts` or `latest.ts` is still linted. |
| Unit factors `60`, `1000`, `1024` in `ignore` | `10 * 1024 * 1024` and `24 * 60 * 60 * 1000` keep one warning each, on `10` and `24`. `7 * 24 * 60 * 60 * 1000` keeps two. A disable with a reason clears it. |
| Companion rules, each against code that should trip it | All 6 trip at the setting in the table |
| 20 `ts` blocks type-checked on TypeScript 6.0.3 in strict mode (implicit `any` allowed), missing names declared | 17 compile. `setStatus('clsoed')` fails with TS2345, as the text says. The 2 compound-condition blocks hold a literal `{ ... }` and do not parse. A planted type error was caught. |
| Before and after of `checkout`, `handle` and the compound condition, plus `nextPollDelay` | Before and after gave the same result on every input tried, with the helpers the samples name written as stand-ins. Delays cap at 30,000. A planted failure was caught. |
| Detector flags `performance.now() + 180_000` and passes a named constant | Confirmed by direct import, 2026-10-24 |

Not checked:

- Quotes and rule numbers inside the books (*Clean Code* G25, G29 and "ugly", "comments as deodorant"), and chapter numbers against a printed copy. Chapter numbers were read only from the publisher's contents data on learning.oreilly.com. A copy of each book settles it.
- S109 for C and C++. That analyzer has no public repo, and [the rules site is gone](https://www.sonarsource.com/products/sonarqube/rules/). A SonarQube server with the C++ analyzer settles it.
- S109 in Java was read in the analyzer's rule files, not run. A machine with a JDK settles it.
