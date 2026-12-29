# Sources

Checked 2026-12-29. When a file changes, update its row here. Check dates live in this file only.

## Versions

Read from the npm registry (`dist-tags.latest`) on 2026-12-29.

| Package | Version | Note |
| --- | --- | --- |
| `tailwindcss`, `@tailwindcss/node`, `@tailwindcss/cli`, `@tailwindcss/vite`, `@tailwindcss/postcss` | 4.3.5 (2026-11-06) | 4.3.4 is 2026-11-02. No 4.4 or 5.x release or prerelease tag: the `next` dist-tag is `4.0.0` and `insiders` builds are `0.0.0-insiders.*`. `v3-lts` is 3.4.19. `@tailwindcss/turbopack` and `@tailwindcss/webpack` are published at 4.3.5 (turbopack first shipped in 4.3.4). |
| `@tailwindcss/typography`, `@tailwindcss/forms` | 0.5.20, 0.5.11 | `@tailwindcss/container-queries` 0.1.1 is obsolete on v4 |
| `shadcn` | 4.24.1 | Base UI default since 2026-07-02, React Aria base since 2026-07-17, `cn` package since 2026-09-03 |
| `cn` | 0.5.2 | Installed and run |
| `class-variance-authority` | 0.7.1 | `cva@beta` is 1.0.0-beta.12 |
| `tailwind-variants` | 4.2.2 (2026-12-28) | Installed and run. 4.2.x only fixes bugs and adds type parameters. 4.0 (2026-10-29) dropped the `tailwind-merge` peer and moved `twMergeConfig` to `tailwind-variants/config`. |
| `tailwind-merge` | 3.7.3 | Installed and run. README still says Tailwind 4.0 up to 4.3. |
| `eslint`, `eslint-plugin-better-tailwindcss` | 10.17.0, 4.12.0 | Installed and run |
| `eslint-plugin-tailwindcss` | 4.4.0 | Supports v4 |
| `prettier-plugin-tailwindcss` | 0.8.1 | |
| `storybook` and addons | 11.1.2 (2026-12-28) | Installed and run. 11.0.0 is 2026-12-01, needs Node 22.12. 10.x is at 10.6.11. `addon-essentials` has no release after 8.6.x. |
| `chromatic`, `@playwright/test` | 19.0.3, 1.66.1 | Chromatic 19.0.0 (2026-12-14) turned TurboSnap on by default |
| `@changesets/cli` | 3.2.0 | v3 is `latest` |
| `turbo`, `pnpm`, `knip`, `syncpack`, `publint`, `@arethetypeswrong/cli` | 2.11.18, 12.31.0, 6.59.0, 15.6.0, 0.3.25, 0.18.6 | `publint` and `attw` run on a package with the sample `exports` |
| `style-dictionary`, `@terrazzo/cli`, `@terrazzo/plugin-tailwind`, `@tokens-studio/sd-transforms` | 5.8.1, 2.11.0, 2.11.0, 2.0.3 | Style Dictionary and Terrazzo run on the DTCG sample |
| `@adobe/leonardo-contrast-colors` | 1.1.0 | No OKLCH output |

## By file

| File | Checked against |
| --- | --- |
| [SKILL.md](./SKILL.md) | The resources below. Traps were each reproduced or traced to a cited page. |
| [tokens.md](./resources/tokens.md) | Tailwind docs: Theme variables (namespaces, `@theme inline` and its reason, `@theme static`, resets, keyframes, sharing a theme file). Tailwind 4.3.5 source `index.ts` `parseThemeOptions` (`reference` and `default` exist but are undocumented, so not taught). Property-scoped namespaces found in the 4.3.5 build output (`["--background-color","--color"]` and 15 more) and confirmed with `candidatesToCss`; the background-color and text-color docs pages list only `--color-*`. Closed-scale behaviour run on 4.3.5. shadcn Theming page (pair convention, token table format). DTCG 2025.10 Format, Color and Resolver modules at designtokens.org. Terrazzo Tailwind integration docs. Style Dictionary DTCG page ("2025.10 does not have full support yet") and predefined formats. Figma help: Modes for variables (DTCG import and export, import limits). Figma Plugin API `Variable.codeSyntax`. Primer token names page, Atlassian design tokens and use-tokens-in-code pages, Spectrum design tokens page, Material Web theming docs. |
| [color-and-themes.md](./resources/color-and-themes.md) | WCAG 2.2 Recommendation (1.4.3, 1.4.11, large text). WCAG 3.0 Working Draft of 10 September 2026 (contrast algorithm "yet to be determined", "does not replace WCAG 2"). MDN `oklch()`, relative colours, `light-dark()` (needs `color-scheme`), `forced-color-adjust`. webstatus.dev Baseline data for relative colour syntax, `color-mix()`, `light-dark()`, `color-scheme`, `prefers-contrast`, `forced-colors`, `prefers-reduced-transparency`. Radix Colors "Understanding the scale" (step roles, APCA Lc 60 and 90). Leonardo contrast-colors README. Tailwind dark mode page (variants, the head script). shadcn Button source (`border-transparent`). Contrast numbers produced by `scripts/check-contrast.mjs`. |
| [scales.md](./resources/scales.md) | Tailwind docs: Theme variables (`--text-*--line-height`), Padding (spacing multiplier), Responsive design (breakpoints, units warning, container queries, `@container-size`). Tailwind 4.3.1 changelog (`m-1` emits `var(--spacing)`). Spacing compiled as `calc(var(--spacing) * 4)` under the starter theme, run on 4.3.5. shadcn style button sources (`base-nova` `h-8`, `new-york-v4` `h-9`). The text-style merge trap run on tailwind-merge 3.7.3 and cn 0.5.2. WCAG 1.4.4, 1.4.10, 2.5.8. |
| [extending-tailwind.md](./resources/extending-tailwind.md) | Tailwind docs: Adding custom styles (`@utility`, functional values, `@custom-variant`, `@variant`), Functions and directives (`@source`, `@reference`, `@apply`, `@config` limits, `--spacing()`, `--alpha()`), Detecting classes in source files (dynamic names, `@source inline`, `@source not inline`), Compatibility (CSS modules, style blocks, preprocessors), Styling with utility classes (custom CSS example, no `@apply`). Tailwind 4.3.0 changelog (`tab-*` core utility, stacked and compound `@variant`, `--default()`). `shadcn/tailwind.css` (`data-open` variant), from the shadcn eject docs. Primer ADR-021 CSS layers. Typography and forms plugin READMEs, container-queries README. |
| [components.md](./resources/components.md) | shadcn Button sources for `base-nova` and `new-york-v4` from ui.shadcn.com/r (data-slot, cva, `render` vs `asChild`, no `forwardRef`), shadcn Button docs "As Link" warning, shadcn changelog (Base UI default, React Aria, unified `radix-ui`, `cn` package, composition trees). tailwind-merge 3.7.3 README and configuration docs (does not read `@theme`, colour validator, theme keys). cn 0.5.2 README (`createCn` from `cn/config`). cva beta README ("not covered by semver") and `cva/tools` types. tailwind-variants 4.2.2 README and v3 to v4 migration guide. Tailwind "Styling with utility classes" (props over outside classes). cva output, tv slot merging and the registered-key fix run locally. WCAG 2.2 criteria listed in the table. |
| [architecture.md](./resources/architecture.md) | Tailwind docs: Detecting classes in source files (`node_modules` and `.gitignore` skipped, paths relative to the stylesheet). The package-owned `@source` built with `@tailwindcss/cli` 4.3.5 through a `node_modules` link, with a control run without the line; repeated in CI. `@tailwindcss/node` 4.3.5 resolver (`conditionNames: ["style"]`). shadcn monorepo docs and `templates/next-monorepo` (`globals.css` `@source` lines, package exports). Turborepo Tailwind guide (`prefix(ui)`, compiled UI package) and internal packages page (just-in-time limits). Primer ADR-021. `@primer/react` exports (`./experimental`, `./deprecated`). pnpm catalogs page. publint and attw READMEs. Tailwind IntelliSense README (`experimental.configFile` map, `classFunctions`). prettier-plugin-tailwindcss 0.8.1 README (`tailwindStylesheet` relative to the config, must load last). |
| [distribution.md](./resources/distribution.md) | shadcn docs: registry getting started, registry.json, registry-item.json (item types, `cssVars` targets, `tailwind` deprecated, description guidance), namespaces (env expansion, resolution order, versioning by convention), authentication, GitHub registries (SHA refs, limits), CLI (`view`, `--dry-run`, `--diff`, `registry validate`). shadcn changelog entries for `registry:base`, GitHub registries and private GitHub registries. |
| [enforcement.md](./resources/enforcement.md) | eslint-plugin-better-tailwindcss README, settings docs (`entryPoint`, `cwd`), `no-restricted-classes` docs, 4.0 changelog renames. The full shared config run with ESLint 10.17.0 and the plugin 4.12.0 against planted violations. eslint-plugin-tailwindcss 4.4.0 README. Storybook 11 accessibility testing and autodocs docs, addon-themes API. Chromatic TurboSnap docs. Playwright visual comparisons docs. `audit-classes.mjs` and `check-contrast.mjs` behaviour from the CI fixtures. |
| [governance.md](./resources/governance.md) | Changesets config docs (fixed with globs, linked, independent). Atlassian `no-deprecated-design-token-usage` and use-tokens-in-code pages (lifecycle, recommended config). Primer primitives changelog (deprecated aliases, removals). Primer ADR-019 Deprecating Props, ADR-007, the ADR folder. Primer component lifecycle page and `generated/components.json`. Carbon component checklist, contributing page, `@carbon/upgrade` README. GOV.UK contribution criteria. Nathan Curtis "Team Models for Scaling a Design System": the Medium page returned 403, so the summary is from secondary sources (GOV.UK design notes, Jina Anne's talk slides, Center Centre) and is paraphrased, not quoted. Omlet site, react-scanner README, Figma library analytics docs. |
| [documentation.md](./resources/documentation.md) | Diataxis map and home page. GOV.UK Button page, Primer Button page, Carbon component checklist. Storybook autodocs docs. cva beta `getSchema`. shadcn changelog (markdown docs pages, composition trees) and registry guidance. Markdown and `llms.txt` availability checked by HTTP: shadcn serves both, tailwindcss.com returns 404 for both. |
| [migration.md](./resources/migration.md) | Tailwind upgrade guide (Node 20, new branch, renames, ring, border colour, important, prefix, hover media query, `space-y`, `resolveConfig` removed, `@utility container`). Compatibility page (browser floor, preprocessors). v4.1 blog post (older browser fallbacks). 4.2.0 changelog (`start-*` deprecated, webpack plugin). Functions and directives (`@config` limits, `theme()` deprecated). |
| [templates/theme.css](./templates/theme.css) | Every pair measured by `check-contrast.mjs` (36 pairs, both modes, all pass). Nested dark and light areas checked in Chromium with Playwright 1.66.1. Compiled on 4.3.5 (4.3.3 before 2026-12-17): the default palette, `text-4xl`, `rounded-3xl` and `shadow-xl` do not compile; semantic classes, `bg-transparent`, `text-current`, `z-(--z-modal)` and the custom utilities and variant do. |

## Review record, 2026-12-17

Each section was checked on 2026-12-17 against the pages named. KEEP means no change.

| Section | Disposition | Source and finding |
| --- | --- | --- |
| SKILL.md version line | REVISE | 4.3.3 to 4.3.5. [Releases](https://github.com/tailwindlabs/tailwindcss/releases) and [CHANGELOG](https://github.com/tailwindlabs/tailwindcss/blob/main/CHANGELOG.md): 4.3.4 and 4.3.5 only fix bugs and add `@tailwindcss/turbopack`. No 4.4 exists. The skill's own check passes on 4.3.5. |
| SKILL.md procedure, defaults, traps, checklist | KEEP | The traps were re-run on 4.3.5 through the check script and the lint run below. WCAG 2.2 AA bar re-read at [w3.org/TR/WCAG22](https://www.w3.org/TR/WCAG22/): still the Recommendation of 2024-12-12 (4.5:1 text, 3:1 non-text, 24 by 24 targets). |
| tokens.md | KEEP, version strings moved to 4.3.5 | Theme variables docs unchanged. Property-scoped namespaces: same 15 keys in the 4.3.5 build output, behaviour re-run. DTCG 2025.10 is still the stable version at [designtokens.org](https://www.designtokens.org/). Style Dictionary 5.8.1 and Terrazzo 2.11.0 are minor bumps, no claim here depends on them. |
| color-and-themes.md | KEEP | WCAG 2.2 text re-read. [WCAG 3.0 draft](https://www.w3.org/TR/wcag-3.0/) is still the Working Draft of 2026-09-10 and still says the contrast algorithm is "yet to be determined" and that it "does not replace WCAG 2". |
| scales.md | KEEP | 4.3.1 changelog: `m-1` emits `var(--spacing)`, `p-4` stays `calc(var(--spacing) * 4)`. Re-run on 4.3.5. |
| extending-tailwind.md | KEEP | 4.3.4 only adds whitespace handling to `--default()`. 4.3.1 allows `@apply` with CSS mixins, which the docs do not describe, so not taught. [Functions and directives](https://tailwindcss.com/docs/functions-and-directives) and [Detecting classes](https://tailwindcss.com/docs/detecting-classes-in-source-files) match. |
| components.md | REVISE | `tailwind-variants` 3.3.1 to 4.1.0: the [v3 to v4 guide](https://github.com/heroui-inc/tailwind-variants/blob/main/.docs/migrations/v3-to-v4.md) says `tailwind-merge` is no longer a peer and `twMergeConfig` needs `tailwind-variants/config`. ADD a note and a run showing the merge trap inside `tv()`. `cn` 0.5.2 and `tailwind-merge` 3.7.3 re-run. cva stays at 0.7.1 and the beta at 1.0.0-beta.12. |
| architecture.md | REVISE | Version strings to 4.3.5, pnpm 12.29.0 and the others in the tools table. `catalogMode: strict` was described as refusing versions outside the catalog. The [pnpm catalogs page](https://pnpm.io/catalogs) says it adds unlisted dependencies and fails only outside the range of an existing entry, so the row now says that. The `style` condition re-read in `@tailwindcss/node` 4.3.5. [attw README](https://github.com/arethetypeswrong/arethetypeswrong.github.io/tree/main/packages/cli): `--pack` with pnpm still not advised. |
| distribution.md | KEEP | shadcn docs for registry items, GitHub registries, `view` and `registry validate` re-read. The shadcn changelog has no entry after 2026-10 that touches registries. |
| enforcement.md | REVISE | Plugin 4.12.0 and ESLint 10.17.0: config re-run with planted violations, same results. Storybook 11.0.7 ([MIGRATION.md](https://github.com/storybookjs/storybook/blob/next/MIGRATION.md): Node 22.12, `parameters.a11y.test` and `tags: ['autodocs']` unchanged in the docs). Chromatic CLI 19.0.0 release notes: TurboSnap on by default. 18.18.0 notes: a change to any file the preview imports recaptures every story. Playwright 1.66.0. |
| governance.md | KEEP, Changesets 3.2.0 | Changesets 3.2.0 only adds `--allow-no-changes` to `status` and `version`. |
| documentation.md | KEEP | Storybook autodocs tag docs re-read. tailwindcss.com still 404 for `llms.txt` and `.md` pages, shadcn 200. |
| migration.md | REVISE | Upgrade guide re-read (browser floor, Node 20, renames, prefix, `resolveConfig`). ADD: 4.3.4 shipped `@tailwindcss/turbopack`, but the [Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) still uses PostCSS. |
| README.md, scripts, templates/theme.css | KEEP, 4.3.5 | Counts unchanged (11 resource files, 3 scripts, 36 contrast pairs). |
| REMOVE | none | Nothing in the scope was removed in 4.3.4 or 4.3.5. The unreleased changelog removes an invalid `justify-baseline` utility, which the skill never mentions. |

## Review record, 2026-12-29

This pass ran what earlier passes only read. "Run" means on Tailwind 4.3.5 in a scratch folder.

| Section | Was wrong or out of date | Now, and how it was checked |
| --- | --- | --- |
| templates/theme.css, extending-tailwind.md, SKILL.md, migration.md | Base rules, `focus-ring` and the advice to read `var(--color-x)` broke the skill's own nested theme rule: borders and focus rings kept the light colour in a dark area | `var(--border)`, `var(--ring)` and so on. [Theme docs](https://tailwindcss.com/docs/theme) give the reason (where `var()` resolves). Computed styles read in Chromium before and after. |
| templates/theme.css | `data-theme="light"` inside a dark page changed nothing | The light block also matches `[data-theme="light"]`. Read in Chromium. |
| color-and-themes.md, brand sample | A dark area inside a brand page fell back to the default brand's colour | Selectors cover a dark area in a brand page and a brand panel in a dark page, and an element's own `data-theme` and `data-brand` win over an ancestor's. A brand panel in a light area of a dark page needs its own `data-theme`, and the text says so. 13 nestings of the published samples read in Chromium, two of them with a second brand. |
| color-and-themes.md hover sample, governance.md alias sample | `--primary-hover` and `--accent-legacy` pointed at `--primary` from `:root`, so both kept the default colour in a dark or brand area | The hover expression moved into the inline map. The alias is declared on every element that sets a theme or brand. Same 13 nestings. |
| extending-tailwind.md, SKILL.md, migration.md, `@reference` | The sample referenced the theme file, which has no Tailwind defaults: `@apply p-4` and `@variant md` fail | Reference the app's CSS entry, as [the docs](https://tailwindcss.com/docs/functions-and-directives#reference-directive) do. Both forms compiled. |
| tokens.md | Said plain `@theme` keeps `shadow-md` a variable. The utility inlines the value either way. | Compiled both ways, and read in Chromium. The 4.3.5 build also has a `--divide-color` namespace that the list missed. |
| tokens.md, tools | Nothing said that Style Dictionary's `css` group writes hex | Added, from running 5.8.1. Terrazzo 2.11.0 run with a Resolver file: light and dark blocks both come out as the page says. |
| components.md | The `cn.ts` sample did not type-check: `"type-style"` is not a known group | `extendTailwindMerge<"type-style">`, from the tailwind-merge 3.7.3 types. All TS and TSX samples type-checked with TypeScript 6.0.3 in strict mode. |
| architecture.md | `attw` exits 1 on the sample package, which has no CommonJS build. Primer's [ADR-021](https://github.com/primer/react/blob/main/contributor-docs/adrs/adr-021-css-layers.md) was cited for `:where()`, but it drops `:where()` for a layer. | `--profile esm-only` added (exit 0). Citation corrected. |
| enforcement.md | The `dark:` and `!` patterns missed `hover:dark:bg-card`, `dark:hover:bg-card` and `!mt-2` | New patterns, run with ESLint 10.17.0 and the plugin 4.12.0. `a11y.test` `"error"` and `"todo"` run with Storybook 11.1.2 and addon-vitest: the first fails the run, the second does not, and only `defaultTheme` is checked unless a story sets `globals`. |
| governance.md | 28 Primer ADRs | 27. The 28th file is the template. |
| migration.md | `bg-[--brand]` and the button cursor were missing from the silent changes | [Upgrade guide](https://tailwindcss.com/docs/upgrade-guide). `bg-[--brand]` compiled to `background-color: --brand`. |
| check-contrast.mjs | A `:root` inside `prefers-color-scheme` replaced the light values. Brand files could not see the theme file, so pairs were skipped with exit 0. `grad` hues read as radians. `oklch(from ...)` gave `NaN`. Chart pairs were held to 4.5:1. | All fixed, `--ui-pair` added, and a named pair that cannot be measured now exits 1. `[data-theme=dark]` and `[data-theme="dark"]` count as the same condition. |
| audit-classes.mjs | Counted `!loading` in code as an important class. Missed the taupe, mauve, mist and olive palettes, `border-t-red-500`, coloured shadows and `-mt-[3px]`. | Fixed. Stray quotes, such as `5" pipe` or `/"/g`, do not hide later classes. A single word such as `hidden!` can still be missed after a stray backtick. |
| inspect.mjs | Skipped `.storybook`, one-line `@theme` blocks and a dark variant written as a block | Fixed |
| CI | Pinned Tailwind 4.3.3 | 4.3.5, still the newest release |

Checked and left alone: the other versions in the tables, the quotes from pages that loaded, the Baseline dates (webstatus.dev), the WCAG 2.2 and WCAG 3 text, the shadcn registry samples (`registry validate`, `build` and `add` run with 4.24.1), Changesets `fixed` and `linked` (run with 3.2.0), and the v3 rename table (upgrade tool run on a small v3 project). `getPropertyValue("--color-primary")` in migration.md also stays: Tailwind emits an inline variable when a scanned file names it, and that call does. Run with the CLI and PostCSS, then read in Chromium. A name built at runtime comes back empty.

## Not checked

| Claim | Why, and what would settle it |
| --- | --- |
| Nathan Curtis's team models | The article returns 403. Someone reading it in a browser. |
| Atlassian's token lifecycle, Material's `on-` names, Figma's WEB code syntax and detach analytics | Not found on the pages that loaded on 2026-12-29. The current page for each. |
| TurboSnap recapturing every story after a theme change | Read in Chromatic's docs. A Chromatic project. |
| The `tailwindCSS.*` settings in an editor, private registry headers | Read in the docs. VS Code with the extension, and a registry server. |

## Scripts

| Script | Checked by |
| --- | --- |
| `check-contrast.mjs` | Known ratios in CI: `#767676` on white 4.54, `#999` on white 2.85, OKLCH red (sRGB `#ff0000`) on white 4.00, 50% black over white 3.98, white on black 21. A light `:root` beside a dark media query, a brand file that needs the theme file, and a pair that cannot be measured. The OKLCH conversion uses Björn Ottosson's OKLab matrices and reproduces Tailwind's `blue-600` (`oklch(0.546 0.245 262.881)`) as `#155dfc`. WCAG 2 relative luminance and ratio formulas. |
| `audit-classes.mjs` | A fixture with each kind of bypass planted a known number of times, plus `data-[...]` and `group-[...]` variants and a `!loading` negation that must not count |
| `inspect.mjs` | A fixture monorepo with a package theme, a v3 config file, a surface with no foreground token, and a `.storybook` entry with a one-line `@theme` |

## Prior art

Read for ideas, not as authority.

| Source | Taken |
| --- | --- |
| shadcn's own agent skill (`npx skills add shadcn/ui`) and its design-system reference | Running a project inspector first. The control-heights table. The `type-*` text style reason. |
| jezweb `tailwind-theme-builder` | A symptom, cause, fix table. The dark mode "no flash, works in a private window" checks. |
| wshobson `tailwind-design-system` | `--color-*: initial` and `@theme static` as enforcement tools |
| dylantarre `tokens-structure` | "When to add each tier" and anti-pattern tables |
| Anthropic `skill-creator` | SKILL.md under 500 lines, details in resources, a contents list in long files |

## Not taken

| Claim seen elsewhere | Why not |
| --- | --- |
| `@apply` is deprecated in v4 | It is not. shadcn's own base layer uses it. The docs no longer recommend it for components. |
| `tw-animate-css` does not exist | It does. shadcn's manual install imports it. |
| Wrap colours in `hsl()` | shadcn moved to OKLCH values. |
| `@theme reference` as a public option | Present in the parser, absent from the docs |
| Class order in markup affects which class wins | It does not. CSS order does, which is why `cn` merges. |
| Radix step 11 and 12 meet WCAG 4.5:1 | Radix guarantees APCA values, not WCAG 2 ratios |
