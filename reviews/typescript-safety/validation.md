# TypeScript safety validation

Run on 2026-10-23 with Node 24.21.0. The checker was run again on 2026-11-01 with Node 26.12.1 on Windows, after the catch, hidden `any`, enum, and `type` or `interface` additions. Run again on 2026-12-17 with TS 7.1.2 (see the end of this file).

## Snippet checker

`node reviews/typescript-safety/checks/check-ts-snippets.mjs`

```
ts 7.0.2: 67 blocks compiled
ts 6.0.3: 66 blocks compiled
4 blocks skipped by marker
All TypeScript samples pass.
```

## The checker can fail

Two edits to generics.md, each made on its own and then reverted.

| Edit | Result |
| --- | --- |
| A PASS sample reads `a.lenght` | `generics.md:67 (block line 2): error TS2551: Property 'lenght' does not exist on type 'T'`, exit 1 |
| The FAIL sample gets the constraint that fixes it, so its `@ts-expect-error` has nothing to cover | `generics.md:58 (block line 2): error TS2578: Unused '@ts-expect-error' directive.`, exit 1 |

On 2026-11-01, two edits made on a copy each failed the check as expected: a `.catch((e: unknown) => ...)` PASS sample reading `e.message` gave TS18046, and reading `items[0].x` on the `unknown[]` PASS sample gave TS2571.

The 2026-11-01 run used a copy of the skill with LF line endings and `shell: true` added to the `npx` call. On Windows the checker as committed cannot run: the baseline regex expects a bare LF and finds no block in a CRLF checkout, and `execFileSync('npx', ...)` fails without a shell. CI on Linux is not affected.

## Claims checked by running them

| Claim | Run |
| --- | --- |
| `tsc --init` output on 7.0.2 matches the 5.9 output | Ran `tsc --init` with 7.0.2 |
| TS 7 still emits `.js` and `.d.ts` | `tsc` 7.0.2, `module: nodenext`, `declaration: true` |
| Removed options give TS5102 or TS5108; `ignoreDeprecations: "6.0"` is accepted and inert | One tsconfig per option on 7.0.2 |
| `module Foo {}` gives TS1540, `assert {}` gives TS2880, `tsc file.ts` with a tsconfig gives TS5112 | 7.0.2 and 6.0.3 |
| Template literal `infer` splits emoji differently on 6 and 7; 100,000-member unions give TS2590 | 6.0.3 and 7.0.2 |
| Two npm aliases give `tsc` 7.0.2, `tsc6` 6.0.3, and the 6.0.3 API | npm install, `--version`, `require('typescript').version` |
| The flat config shape in linting.md works and reports the four sample problems; `tseslint.config()` is deprecated. That run used `strictTypeChecked`. The file now starts at `recommendedTypeChecked`. | ESLint 10.13.0, typescript-eslint 8.72.0 |
| Node rejects enums and untyped type imports with the quoted errors; the recommended tsconfig reports TS1294 and TS1484 | Node 24.21.0, `tsc` 7.0.2 |
| Unset `rootDir` with `outDir` and sources under `src/` is TS5011 on 6.0.3 and 7.0.2. `noEmit` does not report it. | `tsc` 6.0.3 and 7.0.2 |
| `module: nodenext` does not imply `target: esnext`, and `module: node20` does not imply `es2023` | `using` and `Set.intersection` on `tsc` 7.0.2 |
| `StrictOmit` on a union of objects collapses to `{}` when the only shared key is omitted | `tsc` 7.0.2 |
| `JSON.parse`, an object literal, spread, and `Object.assign` can forge a `unique symbol` brand | `tsc` 7.0.2 |
| `Array.isArray` on `unknown` gives `any[]`; `import()` of a non-literal specifier gives `any`; `.catch` callback parameters are `any` | `tsc` 7.0.2 and 6.0.3, 2026-11-01 |
| An ambient `const enum` read gives TS2748 under `verbatimModuleSyntax`; `const enum` gives TS1294 under `erasableSyntaxOnly`; a conflicting `extends` gives TS2430 while the intersection gives `never` | `tsc` 7.0.2 and 6.0.3 (TS1294 on 7.0.2 only), 2026-11-01 |
| `use-unknown-in-catch-callback-variable`, `only-throw-error` (and that `throw e` on `unknown` passes), `consistent-type-definitions`, and `no-restricted-syntax` with `TSEnumDeclaration[const=true]` each report the sample problem | ESLint 10.13.0, typescript-eslint 8.72.0, 2026-11-01 |

## Not run

The model tasks in [tasks.md](./tasks.md). They need approval before running.

## Re-run on 2026-12-17

Node 26.12.1 on Windows. The checker now supports `<!-- ts-only: 7.1 -->` (major.minor) and defaults to TS 7.1.2, 7.0.2, and 6.0.3. CI sets the same three for this skill's step only, so the gotchas step keeps its own versions.

```
ts 7.1.2: 69 blocks compiled
ts 7.0.2: 68 blocks compiled
ts 6.0.3: 67 blocks compiled
4 blocks skipped by marker
All TypeScript samples pass.
```

The new 7.1-only FAIL sample in type-level.md was marked `ts-only: 7` for one run with `TS_VERSIONS=7.0.2`. The checker reported `TS2578: Unused '@ts-expect-error' directive` and exited 1, so the sample only passes because 7.1 rejects it. The marker was put back.

| Claim | Run |
| --- | --- |
| `tsc --help` prints `target` default `es2026` and `module` unset; `tsc --init` matches the baseline | `tsc` 7.1.2 |
| `getOrInsertComputed` fails under `target: es2025` and passes under the default `es2026`; `using` and `Temporal` fail until `esnext` | `tsc` 7.1.2 |
| `baseUrl`, `moduleResolution: node`, `target: es5`, `outFile`, `module: amd`, `downlevelIteration`, `esModuleInterop: false`, `alwaysStrict: false` give TS5102 or TS5108; `es3` and `module: none` give TS6046; `ignoreDeprecations: "6.0"` is accepted | `tsc` 7.1.2 |
| TS5011 with `outDir`, sources under `src/`, and no `rootDir` | `tsc` 7.1.2 |
| `Show<A, B>` in the false branch of a distributive conditional gives TS2344 on 7.1.2 and nothing on 7.0.2 or 6.0.3. Dropping the constraint gives `{ all: 'b'; picked: 'a' }` for `Rest<'a' \| 'b', 'a'>`. | `tsc` 7.1.2, 7.0.2, 6.0.3 |
| `require('typescript')` on 7.1.2 gives only `{ version, versionMajorMinor }`; `exports` has `./sync`, `./async`, `./fs`, `./ast`, `./wasm`, and no `unstable` path | npm pack of `typescript@7.1.2` |
| The two aliases give `tsc` 7.1.2, `tsc6` 6.0.3, and the 6.0.3 API | npm install, `--version`, `require('typescript').version` |
| The flat config in linting.md reports a non-exhaustive switch, an unsafe `any` assignment, an unsafe type assertion, and an untyped `.catch` parameter. Same four with `EXPERIMENTAL_backend: 'tsgo'`. | ESLint 10.17.0, typescript-eslint 8.76.0 |

## Re-run on 2026-12-29

Node 26.12.1 on Windows, plus the Node binaries named below from the `node` npm package. The checker passes before and after the edits with the same counts as 2026-12-17, and on `typescript@7.2.0-dev.20261217.1`.

| Claim | Run |
| --- | --- |
| Each FAIL sample fails for the reason in its comment | The 20 `@ts-expect-error` directives were removed on a copy and `tsc` 7.1.2 named 22 errors (two lines have two each). Codes and messages match the comments. |
| The four skipped samples | `express` 5.3.0 with `@types/express` 5.0.6: the augmentation merges. `erasableSyntaxOnly` gives TS1294 on the enum and the parameter property. The untyped type import is TS1484, the `import type` form is clean. 7.1.2, 7.0.2, 6.0.3. |
| Every sample under the config in linting.md | ESLint 10.17.0, typescript-eslint 8.79.0. Found the plugin PASS sample (`no-unsafe-call`) and the brand constructors (`no-unsafe-type-assertion`). Same reports with `tsgo`. |
| Every sample run in Node 26.15.1 | Failures are only missing browser globals, `declare`d values, and the enum Node rejects. The `RegExp.escape` sample printed `false` and was fixed. |
| Removed options and syntax | One tsconfig or file per row on 7.1.2, 7.0.2, 6.0.3 |
| Lib contents | One file per method under `es2025`, `es2026`, and `esnext` |
| `#/` imports, type stripping, and built-in methods | Node 20.20.2, 22.17.0, 22.18.0, 22.24.0, 24.13.0, 24.14.0, 24.24.0, 26.0.0 (methods only), 26.15.1 |
| `ts5to6 --fixBaseUrl` and `--fixRootDir` | `@andrewbranch/ts5to6` 1.1.1 on a scratch project: rebased `paths`, removed `baseUrl`, added `rootDir` |
| The hatch search in escape-hatches.md, copied out of the file | GNU grep 3.0, the same under `LC_ALL=C` and `POSIXLY_CORRECT`, and BusyBox 1.37.0 grep. Same 29 lines from each. |
| Decorators and `accessor` fields pass `erasableSyntaxOnly` and fail in Node | `tsc` 7.1.2, 7.0.2, 6.0.3, and Node 24.24.0 and 26.15.1 |
| `stableTypeOrdering` changes union order on 6.0.3 | `"b" \| "a"` becomes `"a" \| "b"` in the `.d.ts` |

The CI job sets `TS_VERSIONS` twice on purpose. The job-level list is for the gotchas step, and the step-level list is for this skill.
