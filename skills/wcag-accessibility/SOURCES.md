# Sources

Checked 2026-12-29. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Standards status

The skill targets WCAG 2.2 Level AA.

| Standard | Status on 2026-12-29 | Source |
| --- | --- | --- |
| WCAG 2.2 | W3C Recommendation. First published 5 October 2023, republished 12 December 2024 with errata (definition and wording fixes, no new criteria). The [errata page](https://www.w3.org/WAI/WCAG22/errata/), last changed 3 December 2026, lists only editorial changes since then. Still the current version. 31 Level A and 24 Level AA criteria apply once 4.1.1 is dropped, which is the 55 the skill counts | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Appendix A Change Log |
| WCAG 3.0 | Working Draft, 10 September 2026. Not a conformance target. Noted in the skill's intro and README only | [WCAG 3.0](https://www.w3.org/TR/wcag-3.0/) |
| WAI-ARIA 1.2 | W3C Recommendation, 6 June 2023. Latest Recommendation | [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) |
| WAI-ARIA 1.3 | Working Draft, 4 June 2026. Not used | [WAI-ARIA 1.3](https://www.w3.org/TR/wai-aria-1.3/) |
| ARIA in HTML | W3C Recommendation, 11 August 2026 | [ARIA in HTML](https://www.w3.org/TR/html-aria/) |

## Pinned versions read

Read from the npm registry, GitHub releases, and the framework docs on 2026-12-29: React 19.3.1, Next.js 16.5.3, Tailwind CSS 4.3.5, axe-core 4.14.1, `@axe-core/playwright` 4.14.1, `jest-axe` 11.0.0, `eslint-plugin-jsx-a11y` 6.10.2, ESLint 10.17.0, Lighthouse 13.9.1, `@lhci/cli` 0.18.0, `@playwright/test` 1.66.1, `actions/checkout` v7.0.1, `actions/setup-node` v7.2.0, Vitest 5.1.2, `radix-ui` 1.10.1, `lucide-react` 1.96.0. Node 20 reached end of life on 2026-04-30. Node 24 and 26 are supported ([release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)).

## Review record, 2026-12-29

This pass ran the samples. Earlier passes mostly read them. Code changes were reproduced before the edit and run again after it. Wording changes were checked against the source named.

| Section | What was wrong, and what it says now | Source |
| --- | --- | --- |
| SKILL.md: 1.4.13 | The FAIL tooltip did not fail: its content was a child of the hovered element, so it stayed open. The PASS one ignored Escape and keyboard focus. Both replaced. The new one tracks hover and focus apart, so moving the pointer away does not close it while the button has focus. Radix needs a `TooltipProvider` or it throws | [1.4.13](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus), Chromium probe |
| color-contrast.md | Color Highlight for VS Code shows no ratio, only black or white label text, so the line is gone. Default `muted-foreground` on `bg-muted` is 4.34:1. Tailwind v3's gray-400 placeholder (`#9ca3af`) was 2.54:1, so the upgrade did not start the failure | [extension source](https://github.com/enyancc/vscode-ext-color-highlight), [Tailwind v3.4.17 preflight](https://github.com/tailwindlabs/tailwindcss/blob/v3.4.17/src/css/preflight.css), ratio probe |
| forms-and-inputs.md | `street-address` is a multi-line field and not allowed on `<input type="text">`, now `address-line1`. Error borders had a color and no width, so nothing drew. The close button had no name | [HTML autofill table](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill) |
| images-and-media.md | The 125 character limit for alt text is not in WCAG. The logo SVG had two different names, and Chromium exposed both | [Understanding 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) |
| keyboard-navigation.md: focus ring | Default shadcn `--ring` is 2.59:1 on white and `ring-ring/50` is 1.55:1, under the 3:1 in 1.4.11. `ring-2 ring-offset-2` is no longer the shadcn default. Plain `outline-hidden` draws its outline on every button in forced colors mode, focused or not | [Understanding 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [shadcn button](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/button.tsx) |
| keyboard-navigation.md: dialog | With an inline `onClose`, typing "abc" left "a" in the field because focus jumped away. Focus did not return on close, Escape did nothing with no controls inside, and Tab got out past a disabled last button. Hidden inputs, hidden controls, a button that disables itself, and a radio group at the end also let focus out or left Escape dead. Keys are now read on the document, stray focus is pulled back, and only the newest open dialog traps. The note on native `<dialog>` no longer says focus stays inside, because Tab can reach the browser's own controls | [APG Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), Chromium probe |
| keyboard-navigation.md: 2.4.11 | Says which element is covered. Added `scroll-padding` for the whole page | [Technique C43](https://www.w3.org/WAI/WCAG22/Techniques/css/C43) |
| links-and-navigation.md | The 1.4.1 status sample had text, so it did not fail. Link color needs 4.5:1 on the background, not 3:1. Breadcrumbs are a 2.4.8 technique, not a 2.4.5 one, and 2.4.5 exempts steps in a process. `onChange={setLanguage}` sent the user to `/[object Object]`. The selects had no name. 3.2.6 is about order, not place (README.md too) | [G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183), [Understanding 2.4.5](https://www.w3.org/WAI/WCAG22/Understanding/multiple-ways.html), [3.2.6](https://www.w3.org/TR/WCAG22/#consistent-help) |
| motion-and-animation.md | `//` comments in the CSS made browsers drop the `@media` rule after them. The carousel never moved, used undefined functions, and had its pause button after the slides. It now also stops when Previous or Next gets focus. A server-rendered `autoPlay` video kept playing under reduced motion | [APG Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/), Chromium probe |
| page-structure.md | The `order` sample had its labels swapped. 1.3.3 also lists color. The orientation FAIL sample was an empty rule. The clipping text did not clip at 200%, and now says two lines, because three already clip at 100%. The toolbar exception is only for toolbars that must stay in view. The title template and the full titles together printed the site name twice | [1.3.3](https://www.w3.org/TR/WCAG22/#sensory-characteristics), [1.4.10](https://www.w3.org/TR/WCAG22/#reflow), Next.js build |
| pointer-and-touch.md | The cancellation button ignored Enter and Space. The essential exception is for the down-event, and a drag is not in it. An undo button does not excuse acting on the down-event: the up-event has to reverse it. A lone 16 px button passes by spacing. The "20x20" links measured 47x28. The hidden file input was an unnamed Tab stop. Map and scroll buttons were under 24 px. Reorder buttons lost focus when they disabled themselves | [2.5.2](https://www.w3.org/TR/WCAG22/#pointer-cancellation), [2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum), Chromium probe |
| semantic-html.md | SKILL.md sends 2.4.6 here, but the file never mentioned it. One `<h1>`, no skipped levels and one `<main>` are now marked as best practice | [Understanding 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html), [axe rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md) |
| testing-and-auditing.md | Two lint rows were wrong: `label-has-associated-control` does not flag an input with no label, and `div` and `span` clicks belong to `no-static-element-interactions`. The install line lacked `@playwright/test`. The focus trap test failed a correct native `<dialog>`. The keyboard checklist said Space activates links. Only Enter does. `target-size` is the only 2.2 rule and is off by default | [jsx-a11y rules](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/tree/main/docs/rules), axe-core 4.14.1 |
| timing-and-authentication.md | The session warning showed once and never again after an extension. Ctrl+N is reserved by Chrome. Arrow keys are not covered by 2.1.4. A puzzle CAPTCHA is a cognitive function test, so it fails without another path. 3.3.4 also covers test answers, and 3.3.7 also exempts essential re-entry. The top-of-page audio control is technique G170, not a rule | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Understanding 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html), [Chromium reserved commands](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/accelerator_table.cc) |
| marketplace entry | Named the October 2023 text. The one checked is the 12 December 2024 republication | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md frontmatter | REVISE | Description moved to a folded `>` block, text unchanged (under 1024 characters) | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| SKILL.md intro | ADD | One line saying WCAG 3.0 is a Working Draft and the audit target stays 2.2 | [WCAG 3.0](https://www.w3.org/TR/wcag-3.0/) |
| SKILL.md contents list | ADD | Contents list for a file over 100 lines | CONTRIBUTING.md |
| SKILL.md and color-contrast.md contrast matrix | REVISE | 4.5:1, 3:1, large scale is 18 point or 14 point bold. 18pt is 24px and 14pt is 18.67px. The skill said 18.5px, which would count a slightly smaller bold size as large, so it now says 18.67px | [WCAG 2.2, 1.4.3 and Glossary](https://www.w3.org/TR/WCAG22/#contrast-minimum) |
| SKILL.md interactive element table, screen reader snippets | KEEP | Roles and keys match the APG patterns for dialog, tabs, menu button, accordion. `role="status"` and `role="alert"` unchanged in ARIA 1.2 | [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/), [ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) |
| SKILL.md 1.4.13 section | KEEP | Dismissible, hoverable, persistent text matches the criterion. Radix Tooltip closes on Escape (`onEscapeKeyDown`) and keeps hoverable content on by default (`disableHoverableContent` is opt-in) | [WCAG 2.2, 1.4.13](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus), [Radix Tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip) |
| SKILL.md 4.1.3 section | KEEP | Status messages through `role` or properties | [WCAG 2.2, 4.1.3](https://www.w3.org/TR/WCAG22/#status-messages) |
| SKILL.md criteria tables | REVISE | Counts hold: 20 + 20 + 13 + 2 = 55, six new in 2.2. Three names fixed to the spec wording: 2.3.1 Three Flashes or Below Threshold, 2.4.11 Focus Not Obscured (Minimum), 3.3.4 Error Prevention (Legal, Financial, Data). 1.2.1, 1.2.3 and 3.3.8 spelled out in full | [WCAG 2.2 table of contents](https://www.w3.org/TR/WCAG22/) |
| SKILL.md checklist | REVISE | `alt=""` alone hides a decorative image. `aria-hidden` on top of it is not needed | [WCAG 2.2, 1.1.1](https://www.w3.org/TR/WCAG22/#non-text-content) |
| README.md | REVISE | Criterion names as above. Default shadcn `muted-foreground` measured 4.7:1, not 4.8:1. "October 2023" was the first publication, the current Recommendation is the 12 December 2024 republication, so the date line moved here and the README links this file. Counts (11 resources, 55 criteria, 6 new) unchanged | [shadcn globals.css](https://github.com/shadcn-ui/ui/blob/main/apps/v4/app/globals.css) (`oklch(0.556 0 0)`), computed below |
| marketplace entry, root README row | KEEP | Counts still true (55 criteria, 11 resource files) | Count check below |
| color-contrast.md: ratios, hex grays, exceptions | KEEP | `#999` 2.85:1, `#767676` 4.54:1, `#595959` 7.00:1 re-computed. Exceptions match 1.4.3 | Computed below, [WCAG 2.2, 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum) |
| color-contrast.md: tools | REVISE | `npx wcag-contrast` does not run. The npm package is a library with no CLI. Replaced with the axe `color-contrast` rule | [wcag-contrast on npm](https://www.npmjs.com/package/wcag-contrast) (no `bin`) |
| color-contrast.md: placeholder | ADD | Tailwind v4 placeholder default is the current text color at 50%. Near-black text at 50% over white is about 3.7:1 | [Tailwind upgrade guide, New default placeholder color](https://tailwindcss.com/docs/upgrade-guide), browser probe below |
| color-contrast.md: dark mode example | REVISE | Quoted ratios were wrong. `oklch(0.556 0.01 260)` on white is 4.7:1 (was 5.2) and `oklch(0.708 0.008 260)` on `oklch(0.145 0 0)` is 7.6:1 (was 5.8). Both still pass | Computed below |
| keyboard-navigation.md: focus ring | ADD | Tailwind v4 `outline-none` is `outline-style: none`. `outline-hidden` keeps a 2px outline in forced colors mode. Needed when a ring replaces the outline | [Tailwind outline-style](https://tailwindcss.com/docs/outline-style), [upgrade guide](https://tailwindcss.com/docs/upgrade-guide), browser probe below |
| keyboard-navigation.md: 2.4.11, 2.4.13 | KEEP | Wording matches Focus Not Obscured (Minimum). 2.4.13 is AAA | [WCAG 2.2, 2.4.11](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum) |
| keyboard-navigation.md: dialog | REVISE | The custom dialog had no accessible name. Added `aria-labelledby` and a title. Native `<dialog>` with `showModal()` named alongside Radix | [APG Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| keyboard-navigation.md: accordion keys | REVISE | The APG accordion pattern lists Enter, Space, Tab and Shift+Tab only. Arrow, Home and End rows removed from the pattern and noted as optional | [APG Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) |
| keyboard-navigation.md: tabs, menu button | KEEP | Left and Right, Home and End (optional), Enter, Space, Down Arrow match | [APG Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [APG Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) |
| keyboard-navigation.md: scroll containers | ADD | Chrome 132 focuses scrollers with no focusable children by default. axe still has a Safari rule, so `tabIndex={0}` stays | [Chrome for Developers](https://developer.chrome.com/blog/keyboard-focusable-scrollers), [axe rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md) |
| semantic-html.md: landmarks | ADD | `<search>` element (role `search`) ships in Chrome 118, Firefox 118, Safari 17 | [BCD html.elements.search](https://github.com/mdn/browser-compat-data/blob/main/html/elements/search.json), [ARIA in HTML](https://www.w3.org/TR/html-aria/) |
| semantic-html.md: roles table | REVISE | `<output>` has an implicit `status` role. 1.3.6 marked AAA | [ARIA in HTML, output](https://www.w3.org/TR/html-aria/), [WCAG 2.2, 1.3.6](https://www.w3.org/TR/WCAG22/#identify-purpose) |
| semantic-html.md: other sections | KEEP | Heading, list, table, hiding content rules unchanged | [ARIA in HTML](https://www.w3.org/TR/html-aria/) |
| forms-and-inputs.md: required fields | REVISE | ARIA in HTML says authors should not use `aria-required="true"` on an element that has `required`. Example now uses `required` alone | [ARIA in HTML, aria-required](https://www.w3.org/TR/html-aria/) |
| forms-and-inputs.md: other sections | KEEP | `autocomplete` tokens, label methods, error identification, 24 and 44 px targets unchanged | [WCAG 2.2, 1.3.5, 3.3.1, 3.3.3, 2.5.8](https://www.w3.org/TR/WCAG22/) |
| images-and-media.md: video | REVISE | `<track kind="descriptions">` is in the HTML spec but no browser implements it, so the example gave a false pass for 1.2.5. Replaced with a link to a described version, naming techniques G173 and G78 | [HTML spec, track kinds](https://html.spec.whatwg.org/multipage/media.html#attr-track-kind), [BCD track kind descriptions](https://github.com/mdn/browser-compat-data/blob/main/html/elements/track.json) (Chrome, Firefox, Safari `false`), [Understanding 1.2.5](https://www.w3.org/WAI/WCAG22/Understanding/audio-description-prerecorded.html) |
| images-and-media.md: requirements table | REVISE | Live video has no sign language criterion (1.2.6 is prerecorded). Video-only AAA is the media alternative (1.2.8). Audio-only prerecorded has no extra AAA row | [WCAG 2.2, 1.2.1 to 1.2.9](https://www.w3.org/TR/WCAG22/#time-based-media) |
| images-and-media.md: background gradient | REVISE | `bg-gradient` is not a Tailwind class. Now `bg-linear-to-r` | [Tailwind upgrade guide](https://tailwindcss.com/docs/upgrade-guide) |
| images-and-media.md: next/image | REVISE | `priority` has been deprecated since Next.js 16.0.0. Hero example uses `preload`. Redundant `aria-hidden` dropped from the `alt=""` example | [next/image, priority and Version History](https://nextjs.org/docs/app/api-reference/components/image) |
| images-and-media.md: alt text, SVG, audio, background images | KEEP | Unchanged | [WCAG 2.2, 1.1.1](https://www.w3.org/TR/WCAG22/#non-text-content) |
| links-and-navigation.md: use of color | REVISE | "PASS" examples used `green-600` (3.2:1 on white) and `blue-500` (3.8:1), which fail 1.4.3 as text. Now `green-700` (4.9:1) and `blue-700` (6.8:1). `red-600` is 4.8:1 and stays | Computed below, [Tailwind v4 palette](https://cdn.jsdelivr.net/npm/tailwindcss/theme.css) |
| links-and-navigation.md: 2.4.4, 2.4.5, 2.5.3, 3.2.x, 3.2.6 | KEEP | Link purpose, label in name (name contains the visible label), consistent help (same relative order) match the criteria | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| motion-and-animation.md: header | REVISE | 2.3.1 renamed to Three Flashes or Below Threshold. 2.3.3 marked AAA | [WCAG 2.2, 2.3.1](https://www.w3.org/TR/WCAG22/#three-flashes-or-below-threshold) |
| motion-and-animation.md: auto-playing content | REVISE | "More than 5 seconds" applies to moving, blinking, scrolling content only. Auto-updating content has no time threshold in 2.2.2 | [WCAG 2.2, 2.2.2](https://www.w3.org/TR/WCAG22/#pause-stop-hide) |
| motion-and-animation.md: flash thresholds, reduced motion, Tailwind variants | KEEP | Three flashes per second, 25% of a 10 degree field. `motion-safe:` and `motion-reduce:` unchanged in v4 | [WCAG 2.2, 2.3.1](https://www.w3.org/TR/WCAG22/#three-flashes-or-below-threshold) |
| page-structure.md: `generateMetadata` | REVISE | Example read `params.id` synchronously. Next.js 16 removed synchronous `params`. Now awaits `params` | [generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata), [Next.js 16 upgrade guide, Async Request APIs](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| page-structure.md: reflow | REVISE | Added the 256 CSS pixel height test for horizontal-scrolling content | [WCAG 2.2, 1.4.10](https://www.w3.org/TR/WCAG22/#reflow) |
| page-structure.md: text spacing, resize text, orientation, language | KEEP | 1.5, 2, 0.12, 0.16 and 200% match the criteria | [WCAG 2.2, 1.4.12, 1.4.4](https://www.w3.org/TR/WCAG22/) |
| pointer-and-touch.md: target size | REVISE | Exceptions table was missing Equivalent and Essential. Spacing paragraph used a term that is not in the criterion. Now describes the 24 px circle test | [WCAG 2.2, 2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum) |
| pointer-and-touch.md: gestures, cancellation, motion, dragging | KEEP | Match 2.5.1, 2.5.2, 2.5.4, 2.5.7 | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| timing-and-authentication.md: 2.2.1 exceptions | REVISE | There is no security exception. The exceptions are real-time, essential, and 20 hours. Session timeout example no longer shows a countdown that never counted | [WCAG 2.2, 2.2.1](https://www.w3.org/TR/WCAG22/#timing-adjustable) |
| timing-and-authentication.md: 3.3.8 | REVISE | An audio CAPTCHA the user must type does not meet the Alternative exception. Picking the photo you uploaded is allowed at AA (Personal Content), and only fails 3.3.9 at AAA. Both were wrong in the table and the FAIL list | [WCAG 2.2, 3.3.8](https://www.w3.org/TR/WCAG22/#accessible-authentication-minimum), [Understanding 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) |
| timing-and-authentication.md: 1.4.2, 2.1.4, 3.3.4, 3.3.7 | KEEP | Three seconds, remap, turn off or focus-only, reversible, checked, confirmed, auto-populate or select | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| testing-and-auditing.md: axe tags | REVISE | `['wcag2a', 'wcag2aa', 'wcag22aa']` skipped every WCAG 2.1 rule. Now lists all five tags. Browser probe below | [axe-core API, tags](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md#axe-core-tags) |
| testing-and-auditing.md: ESLint | ADD | `eslint-plugin-jsx-a11y` 6.10.2 peers stop at ESLint 9. `npm install` with ESLint 10 fails with `ERESOLVE`. Works with `--legacy-peer-deps` | npm registry, probe below |
| testing-and-auditing.md: jest-axe | KEEP, ADD | `jest-axe` 11.0.0 works unchanged under Vitest 5.1.2 | Probe below |
| testing-and-auditing.md: CI workflow | REVISE | `actions/checkout@v4` to `v7`, `actions/setup-node@v4` to `v7`, Node 20 (end of life 2026-04-30) to 24 | [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node), [Node release schedule](https://github.com/nodejs/Release/blob/main/schedule.json) |
| testing-and-auditing.md: Lighthouse CI | REVISE | `lighthouserc.js` moved out of the `bash` block into its own `js` block. Options unchanged | [Lighthouse CI configuration](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md) |
| testing-and-auditing.md: manual checklist, screen reader table | KEEP | Unchanged | WCAG 2.2 |
| All 11 resource files | ADD | Contents list under the title, for files over 100 lines | CONTRIBUTING.md |

## Considered, not added

- CSS `reading-flow` (a fix for DOM order against visual order in flex and grid, relevant to 1.3.2 and 2.4.3). MDN marks it experimental, so the skill still says to keep DOM order and visual order together.
- Legal dates. The skill names no law, and none of these change what to build for 2.2 AA. Checked 2026-12-29: the ADA Title II web rule asks for WCAG 2.1 AA, and its dates moved to 26 April 2027 (50,000 people or more) and 26 April 2028 (smaller entities and special districts) in the [April 2026 interim final rule](https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web). ETSI lists EN 301 549 V4.1.1 as [published September 2026](https://www.etsi.org/deliver/etsi_en/301500_301599/301549/04.01.01_60/). Its text was not read.
- WAI-ARIA 1.3 and WCAG 3.0 Working Drafts. Nothing in either changes a 2.2 AA check.

## Claim homes

| Claim home | Checked against |
| --- | --- |
| [SKILL.md](./SKILL.md) | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) (criteria names, levels, and the 55 count), [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) |
| [color-contrast.md](./resources/color-contrast.md) | WCAG 1.4.3, 1.4.6, 1.4.11. Tailwind v4 theme and upgrade guide. shadcn `globals.css` |
| [keyboard-navigation.md](./resources/keyboard-navigation.md) | WCAG 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11, 2.4.13, and 1.4.11 for the focus ring. APG dialog, tabs, accordion, menu button. Tailwind outline-style |
| [semantic-html.md](./resources/semantic-html.md) | WCAG 1.3.1, 2.4.6, 4.1.2. ARIA in HTML, WAI-ARIA 1.2. axe-core rule list |
| [forms-and-inputs.md](./resources/forms-and-inputs.md) | WCAG 1.3.5, 3.3.1, 3.3.2, 3.3.3. ARIA in HTML |
| [images-and-media.md](./resources/images-and-media.md) | WCAG 1.1.1, 1.2.x, 1.4.5. HTML spec and MDN BCD for `track`. next/image docs |
| [links-and-navigation.md](./resources/links-and-navigation.md) | WCAG 1.4.1, 2.4.4, 2.4.5, 2.5.3, 3.2.1 to 3.2.4, 3.2.6 |
| [motion-and-animation.md](./resources/motion-and-animation.md) | WCAG 2.2.2, 2.3.1, 2.3.3. APG carousel |
| [page-structure.md](./resources/page-structure.md) | WCAG 1.3.2 to 1.3.4, 1.4.4, 1.4.10, 1.4.12, 2.4.2, 3.1.1, 3.1.2. Next.js generateMetadata |
| [pointer-and-touch.md](./resources/pointer-and-touch.md) | WCAG 2.5.1, 2.5.2, 2.5.4, 2.5.7, 2.5.8 |
| [timing-and-authentication.md](./resources/timing-and-authentication.md) | WCAG 1.4.2, 2.1.4, 2.2.1, 3.3.4, 3.3.7, 3.3.8. Understanding 3.3.8 |
| [testing-and-auditing.md](./resources/testing-and-auditing.md) | axe-core API and rule list, `eslint-plugin-jsx-a11y`, `jest-axe`, Playwright, Lighthouse CI, Actions |

## Not checked

- Screen reader names, keys and announcements (VoiceOver, NVDA, JAWS, TalkBack). Needs a person on each platform.
- Firefox and Safari. Every browser probe ran in Chromium only.
- The `AlertDialog` sample on real shadcn parts. It was rendered with stand-ins.
- The GitHub Actions workflow on a runner, and the two install commands in the README.
- That Chrome keeps Ctrl+N from the page. Read in the Chromium source, not pressed in a real window.

## Probes, 2026-12-29

On Windows with Node 26.12.1, Chromium 161 headless, Tailwind 4.3.5 and the default shadcn tokens.

- **Criteria.** A script compared every number, name and level in SKILL.md and README.md with the headings of the Recommendation: 55 of 55 match in both. It also looks for each number in the file its row names. A planted wrong level was caught.
- **Samples.** All 111 code blocks extracted. The JSX was rendered in 208 pieces and each run through axe-core 4.14.1 with the five tags. What still reports a violation is a FAIL sample or a snippet that shows one attribute.
- **Behavior.** Playwright scripts for hover, Escape, Tab order, forced colors, sticky headers, reorder focus, file picker, timers and hydrated video, before and after the fixes.
- **Focus trap.** 22 Tab, Shift+Tab, Escape and focus-return cases: hidden input first, a button that disables itself, radio groups first and last, hidden controls, a disabled fieldset, `<details>`, an iframe, an SVG `<use href>` icon, focus moved by script, StrictMode, and two open dialogs, nested and side by side. The version before failed 12 of the first 16. Known limit: `autoFocus` inside still loses the trigger, so the sample says not to use it.
- **Types.** The tooltip, dialog, carousel, session and language samples pass `tsc --strict` 6.0.3. The old `onChange={setLanguage}` fails it.
- **Playwright sample.** Passes on a custom dialog and a native `<dialog>`, fails on a dialog with no trap.
- **ESLint 10.17.0, `jest-axe` 11.0.0 on Vitest 5.1.2, Lighthouse 13.9.1, `@lhci/cli` 0.18.0, Next.js 16.5.3 build.** All ran as printed. A page with no `alt`, label or `lang` scored 0.48 and failed the `minScore` assertion.

## Probes, 2026-12-17

Each ran on the versions in "Pinned versions read", on Windows with Node 26.12.

- **Contrast ratios.** WCAG relative luminance on sRGB, OKLCH converted to sRGB with the CSS Color 4 matrices, alpha blended in sRGB as browsers do. On white: `#999999` 2.85, `#767676` 4.54, `#595959` 7.00, Tailwind v4 `red-600` 4.76, `green-600` 3.22, `green-700` 4.94, `blue-500` 3.76, `blue-700` 6.82. shadcn `oklch(0.556 0 0)` 4.73, at 60% opacity 2.29. `oklch(0.708 0.008 260)` on `oklch(0.145 0 0)` 7.6. `oklch(0.145 0 0)` at 50% on white 3.71.
- **Browser, Chromium 161 headless, Tailwind 4.3.5 compiled with `@tailwindcss/cli`.** An input with no `placeholder:` class has `::placeholder` color `oklab(0.145 0 0 / 0.5)`. With forced colors emulated, `outline-none` leaves `outline-style: none` and `outline-hidden` gives `solid 2px`. `bg-linear-to-r` renders a `linear-gradient`. axe on one page with `text-green-600` text and three 16 px links 4 px apart: tags `wcag2a` + `wcag2aa` report `color-contrast` only, `wcag22aa` alone reports `target-size` only, all five tags report both.
- **`jest-axe` 11.0.0 under Vitest 5.1.2 and jsdom.** `expect.extend(toHaveNoViolations)` passed a clean `<button>` and failed an `<img>` with no `alt`.
- **ESLint.** `npm i eslint@10 eslint-plugin-jsx-a11y` stopped with `ERESOLVE` (peer `eslint@^3 || ... || ^9`). With `--legacy-peer-deps`, `jsxA11y.flatConfigs.recommended` in a flat config reported `jsx-a11y/alt-text` on an `<img>` with no `alt`.
- **Count.** Parsing the WCAG 2.2 text for `(Level A)` and `(Level AA)` found 31 and 24, so 55, split 20, 20, 13, 2 across the four principles.
