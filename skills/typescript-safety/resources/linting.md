# Linting with types

The compiler checks that types line up. It does not report unsafe use of `any`, promises nobody awaits, or conditions that can never be false. typescript-eslint's type-aware rules do.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- TS 7 and typescript-eslint
- Which config
- Rules worth turning on by hand
- Setup
- Checklist

## TS 7 and typescript-eslint

typescript-eslint 8.x supports TypeScript `>=4.8.4 <6.1.0`. By default it loads `import 'typescript'`. On TS 7 that import is only the version file. 7.1 has its API at `typescript/sync` (and `async`, `fs`, `ast`). Until a release supports 7.x, install both: TS 7 for `tsc`, and TS 6 under the `typescript` name for the linter.

```json
{
  "devDependencies": {
    "typescript": "npm:@typescript/typescript6@^6.0.2",
    "@typescript/native": "npm:typescript@^7.1.2"
  }
}
```

With these two aliases, `tsc` runs 7.1, `tsc6` runs 6.0, and `import 'typescript'` loads the 6.0 API that typescript-eslint uses. Code that compiles cleanly on 6.0 with `stableTypeOrdering` on and no `ignoreDeprecations` type-checks the same on 7.x, apart from the exceptions in [upgrade-6-to-7.md](./upgrade-6-to-7.md), so the linter and `tsc` agree on ordinary TypeScript. The linter runs 6.0 without that flag, so a rare result that depends on union order can differ between the two. Editor support for Vue, Svelte, Astro, and similar files on 7.1 comes from content mappers, which are still pre-release (see [upgrade-6-to-7.md](./upgrade-6-to-7.md)).

typescript-eslint 8.73 added an opt-in native backend, `parserOptions.projectService: { EXPERIMENTAL_backend: 'tsgo' }`. It reads types from TS 7.1 installed as `@typescript/native`, the alias above, and still needs TS 6 next to it. It does not support `allowDefaultProject`, `extraFileExtensions`, or the legacy `project` option yet, and its docs call it experimental. Keep the default backend in CI until that changes. Check the typescript-eslint dependency versions page before relying on any of this.

## Which config

| Config | Adds | Pick it when |
| --- | --- | --- |
| `recommendedTypeChecked` | `no-unsafe-argument`, `no-unsafe-assignment`, `no-unsafe-call`, `no-unsafe-member-access`, `no-unsafe-return`, `no-floating-promises`, `no-misused-promises`, `restrict-template-expressions`, `only-throw-error`, plus `no-explicit-any` and `ban-ts-comment` from the syntax `recommended` config it extends | Every project. typescript-eslint's own advice is to start here, together with `stylisticTypeChecked`. |
| `strictTypeChecked` | The above, plus `no-unsafe-enum-assignment`, `no-unnecessary-condition`, `no-non-null-assertion`, `use-unknown-in-catch-callback-variable`, and more | Most of the team is confident with TypeScript. It is not semver-stable, so a minor release can add errors. |
| `stylisticTypeChecked` | `consistent-type-assertions`, `prefer-nullish-coalescing`, and other consistency rules | Alongside either of the above |

`ban-ts-comment` in `recommended` allows `@ts-expect-error` only with a description of at least 3 characters (10 in `strict`), and reports `@ts-ignore` and `@ts-nocheck`.

## Rules worth turning on by hand

These are in none of the recommended, strict, or stylistic configs (only in `all`):

| Rule | Catches |
| --- | --- |
| `switch-exhaustiveness-check` | A switch over a union that misses a member. Same job as `satisfies never`, without the default branch. |
| `no-unsafe-type-assertion` | `as T` that narrows to a type the value is not known to be |
| `consistent-type-imports` | Type-only imports without `import type`. With `verbatimModuleSyntax`, `tsc` already reports TS1484, and the two can double-report. Keep the rule if you want the autofix. Turn it off if the compiler error is enough. |
| `strict-boolean-expressions` | `if (count)` where `0` is a valid count, `if (name)` where `''` is valid. Noisy on old code. |

Rules other files in this skill point to:

| Rule | Where it is set | Why | Read |
| --- | --- | --- | --- |
| `use-unknown-in-catch-callback-variable` | `strictTypeChecked`. Turn it on by hand on `recommendedTypeChecked`, as the sample below does. | `.catch((e) => ...)` gives `e` the type `any` | [narrowing.md](./narrowing.md) |
| `only-throw-error` | `recommendedTypeChecked` | Throwing a value that is not an `Error` | [narrowing.md](./narrowing.md) |
| `consistent-type-definitions` | `stylistic` and `stylisticTypeChecked`, default `interface` | Mixed `type` and `interface` for object shapes | [type-level.md](./type-level.md) |
| ESLint core `no-restricted-syntax`, selector `TSEnumDeclaration[const=true]` | By hand | `const enum` breaks single-file tools | [node-and-emit.md](./node-and-emit.md) |

## Setup

Typed linting needs `parserOptions.projectService`, which reads the nearest tsconfig for each file. Use ESLint's `defineConfig`: typescript-eslint's own `tseslint.config()` helper is deprecated in its favour.

Start with `recommendedTypeChecked`. Swap in `strictTypeChecked` once the project is clean.

The sample below was run on ESLint 10.17, typescript-eslint 8.76, and the TS 6/7 aliases above, once with the default backend and once with `EXPERIMENTAL_backend: 'tsgo'`. Both reported the same problems.

```js
// eslint.config.mjs
import eslint from '@eslint/js'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
)
```

Type-aware rules are slower than syntax rules because they build the program. Run them in CI and in the editor, not in a pre-commit hook on every file.

## Checklist

- [ ] typescript-eslint is on a `*TypeChecked` config with `projectService`
- [ ] On TS 7, the linter gets TS 6 through the alias, and `tsc` runs 7
- [ ] `switch-exhaustiveness-check`, `no-unsafe-type-assertion`, and `use-unknown-in-catch-callback-variable` are turned on
- [ ] `ban-ts-comment` is not turned off
- [ ] CI runs `tsc --noEmit` and `eslint`, and fails on either
