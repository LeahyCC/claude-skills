# Sources

Checked 2026-12-29. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Review record, 2026-12-29

Every cited page was downloaded and each credited rule or quote looked up in its text. Every code sample was run.

| Section | What changed and why | Source |
| --- | --- | --- |
| Toast samples (confirmation, notifications) | The Radix `<Toast>` and `<ToastTitle>` are deprecated and `shadcn add toast` refuses to install them on Radix. Samples now call Sonner. `altText`, which repeated the button label, went with them. | [shadcn Toast, Radix](https://ui.shadcn.com/docs/components/radix/toast), [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast) |
| SKILL.md: component set | New shadcn projects use Base UI by default. It has no `asChild`, and its own `toast.add()`. Its dialog and toast action buttons don't close anything by themselves, so the PASS dialogs now close in `onClick`. | [Base UI as the default](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default) |
| confirmation: danger button | `bg-destructive text-destructive-foreground` on `AlertDialogAction` rendered black on Radix, and red with black text on Base UI. The theme has no `destructive-foreground` token. Now `variant="destructive"`. | Run, below |
| confirmation: list in the description | `<ul>` inside a `<p>` is a hydration error. Now `asChild` with a `<div>`. | Run, below |
| confirmation: three buttons | "AlertDialog only supports a cancel/action pair" was false. The difference is that it ignores clicks outside. | Run, below |
| confirmation: cancel label | Added that Apple always uses "Cancel". | [HIG, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) |
| notifications: toast with a button | 5-8 seconds was too short. Polaris and the Radix undo sample use 10. Carbon keeps it until dismissed. | [Polaris toast](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/components/deprecated/toast.mdx), [Carbon notifications](https://www.carbondesignsystem.com/building-blocks/core/patterns/notifications) |
| notifications: accessibility | Added that what a toast offers must exist elsewhere, or the timer falls under SC 2.2.1. | [Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) |
| notifications: long tasks | Removed "new notifications trigger push notifications". An in-page toast does not. | Sonner source |
| notifications: permissions | "Significantly improves opt-in" had no source. Replaced with the 12% figure NN/g cites. Added Apple's one button rule. | [Permission requests](https://www.nngroup.com/articles/permission-requests/), [HIG, Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) |
| errors: empty required fields | Said to validate on blur. NN/g shows that as a bad example, and Smashing says submit only. | [Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/), [Inline Validation](https://www.smashingmagazine.com/2022/09/inline-validation-web-forms-ux/) |
| errors: summaries | NN/g says a summary can't be the only sign of an error. GOV.UK says to link each one. Both added, with GOV.UK's submit-only rule. | [Errors in Forms](https://www.nngroup.com/articles/errors-forms-design-guidelines/), [Error summary](https://design-system.service.gov.uk/components/error-summary/), [Validation](https://design-system.service.gov.uk/patterns/validation/) |
| empty and loading: under 1 second | Said to show a spinner. NN/g says not to. | [Progress Indicators](https://www.nngroup.com/articles/progress-indicators/), [Skeleton Screens](https://www.nngroup.com/articles/skeleton-screens/) |
| microcopy: required fields | Marking required fields was the FAIL example. NN/g recommends it, GOV.UK does the opposite. Both now shown. | [Marking Required Fields](https://www.nngroup.com/articles/required-fields/), [Question pages](https://design-system.service.gov.uk/patterns/question-pages/) |
| microcopy: placeholders | They vanish on typing, not on focus. PASS samples had labels that pointed at nothing. | [Placeholders](https://www.nngroup.com/articles/form-design-placeholders/), run below |
| microcopy: toggles | The "when turned on" line is in the HIG, on the Writing page. | [HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing) |
| Quotes | Microsoft, Atlassian (two) and NN/g quotes were paraphrases. Now the page's own words. | Pages linked in each file |
| auditing: metrics | The metrics are from a different NN/g article. Linked. | [Content Standards in Design Systems](https://www.nngroup.com/articles/content-design-systems/) |
| auditing: i18n sample | Labelled TypeScript but did not parse. next-intl can't resolve flat dotted keys. Now nested `jsonc`. | Run, below |
| Audit commands, all files | They matched quoted strings only, so they missed JSX text such as `<Button>Submit</Button>`. Two that filtered lines instead of files now list files, with `xargs -r` so no match prints nothing. | Run, below. [Apple's xargs page](https://github.com/apple-oss-distributions/shell_cmds/blob/main/xargs/xargs.1) lists `-r` as accepted and doing nothing, in macOS 13 and in the current source |
| SKILL.md: "we" | Apple's change of December 16, 2025 says to avoid "we". Atlassian prefers it. Added to the split. | [HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing), [Atlassian style](https://atlassian.design/foundations/content/language-and-grammar) |
| voice-and-tone: contractions | "Never contract in destructive action consequences" went against every dialog sample. Removed. Added GOV.UK's rule on negative contractions. | [GOV.UK, Use clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/) |
| Polaris links | The repo is archived and renamed `polaris-react-archive`. Its voice and tone page is gone. | [polaris-react-archive](https://github.com/Shopify/polaris-react-archive) |

### What was run

- shadcn CLI 4.24.1 (nova style), radix-ui 1.10.1, @base-ui/react 1.10.0, Sonner 2.0.8, React 19.3.1, TypeScript 6.0.3, in scratch projects outside the repo.
- All 69 TSX blocks, split into 144 samples, were type-checked and rendered in Chromium. Before the edits, 10 of 143 failed on Radix. Now none do. A planted typo in a prop failed the type-check.
- On Base UI, the only samples that still fail are the ones using `asChild` or Sonner calls, as the notes in SKILL.md and notifications-and-status.md say. Rendering doesn't show what a button does, so every dialog and a toast with a button were also clicked, on both sets. The PASS dialogs close on both, by mouse, by Enter and by Escape.
- FAIL samples are FAIL for their wording or layout, not because they break, so they compile too.
- axe-core 4.14.1 for labels and contrast. The tooltip sample measured 4.17:1 and was fixed.
- The 4 TypeScript and JSON samples, and the message file in next-intl 4.17.5 and intl-messageformat 13.0.0.
- All 48 audit commands, against files made from the samples. Before the edits 28 found nothing. Now each matches a sample or a planted line. The old and new commands were also run on one list of UI strings, and the new ones find all the text the old ones did.

### Not checked, or not fixed here

- Kinneret Yifrah's book, credited for "one entity = one term". No page to read, so the credit was replaced with Microsoft's.
- "Every extra field reduces conversion" had no source. Replaced with what NN/g says about abandoned forms in [Marking Required Fields](https://www.nngroup.com/articles/required-fields/).
- A fast double click on the delete button runs its handler twice, on both sets, because the dialog is still fading out. The samples don't guard against it.
- `xargs -r` on a Mac. Only Apple's page was read, nothing was run there.
- Material 3 content design. The page needs JavaScript and its HTML has no text.
- shadcn's own colours in the nova style: destructive buttons measure 3.97:1 and `Alert` text 4.49:1 in the light theme, under the 4.5:1 that WCAG asks for. That is a theme setting, not copy.
- House rules with no guide behind them: the neutral trigger button before a red confirm (Apple only uses the destructive style when the person didn't choose the action), the voice scores for named brands, and the landing page section.

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md: 3 C's test | REVISE | Linked the actual NN/g article. It says clarity is the primary task of informative microcopy, then concision and character. | [The 3 C's of Informational Microcopy](https://www.nngroup.com/articles/3-cs-microcopy/) |
| SKILL.md: 3 I's (principle 4) | KEEP | Inform, influence, interact still match. | [The 3 I's of Microcopy](https://www.nngroup.com/articles/3-is-of-microcopy/) |
| SKILL.md: plain language (principle 1) | REVISE | The "reading age of 9" claim for GOV.UK is not on the current pages. Replaced with the clear-language page. Polaris 7th grade kept. | [GOV.UK, Use clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/), [Polaris fundamentals](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/content/fundamentals.mdx) |
| SKILL.md: front-load (principle 3), 25 word sentences | KEEP | GOV.UK frontloads and calls it an inverted pyramid. It says to split sentences over 25 words. | [GOV.UK, Create a clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/) |
| SKILL.md: never blame the user (principle 5), banned words | KEEP | NN/g still says not to use invalid, illegal or incorrect, and to avoid humor in errors users can hit again. HIG still calls "oops!" unnecessary. | [Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/), [Apple HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing) |
| SKILL.md: voice is constant (principle 6) | REVISE | The quoted line is not in the HIG. Now a paraphrase of "set a voice, then vary tone by situation". | [Apple HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing) |
| SKILL.md: read aloud (principle 8) | KEEP | HIG and Microsoft both say to read text aloud. | [Apple HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing), [Microsoft top 10 tips](https://learn.microsoft.com/en-us/style-guide/top-10-tips-style-voice) |
| SKILL.md: contents list | ADD | File is over 100 lines. | CONTRIBUTING.md |
| README.md | REVISE | GOV.UK link moved. Removed the "Last verified" date, which now lives here. | [GOV.UK writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/) |
| voice-and-tone.md | REVISE, ADD | GOV.UK link moved. 3 C's link added. Contents list added. | NN/g and GOV.UK pages above |
| microcopy.md: toggles | REVISE | The quoted HIG line about "when turned on" is not in the current Toggles page. Replaced with what the page says. | [Apple HIG, Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles) |
| microcopy.md: sentence case | REVISE | Microsoft says to use sentence-style capitalization most of the time. The "when in doubt" quote is not on the page. | [Microsoft capitalization](https://learn.microsoft.com/en-us/style-guide/capitalization) |
| microcopy.md: other sections | KEEP | HIG still says to use a verb on buttons and avoid "Click here". | [Apple HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing) |
| errors-and-validation.md: 13 guidelines | KEEP | The article lists 12 guidelines plus one for total failure, 13 in all. | [Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/) |
| errors-and-validation.md: validation timing | REVISE | The quote was a paraphrase. Now the real NN/g wording. | [Errors in Forms](https://www.nngroup.com/articles/errors-forms-design-guidelines/) |
| errors-and-validation.md: accessibility | ADD | Added WCAG 2.2 SC 3.3.1, 3.3.2 and 3.3.3, which the error and label copy has to meet. | [Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html), [Error Suggestion](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html), [Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html) |
| confirmation-and-danger.md | REVISE | HIG allows OK in purely informational alerts only. Rule now says so. Alert buttons: one or two word verbs, Cancel for cancel. | [Apple HIG, Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) |
| empty-and-loading.md | KEEP | HIG still says to give clear next steps on blank screens. NN/g 1 second flow limit unchanged. | [Apple HIG, Writing](https://developer.apple.com/design/human-interface-guidelines/writing), [Response times](https://www.nngroup.com/articles/response-times-3-important-limits/) |
| notifications-and-status.md | KEEP | Polaris toast page: 3 words, noun plus verb, examples "Product updated" and "Internet disconnected". The component is marked deprecated, the content guidance still stands. HIG says to use an alert, not a notification, for errors. | [Polaris toast](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/components/deprecated/toast.mdx), [Apple HIG, Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications), [NN/g indicators, validations, notifications](https://www.nngroup.com/articles/indicators-validations-notifications/) |
| onboarding-and-ctas.md | KEEP | NN/g UX copy sizes article still live. | [UX Copy Sizes](https://www.nngroup.com/articles/ux-copy-sizes/) |
| auditing-and-refactoring.md | REVISE, REMOVE | The NN/g "Brevity Techniques" link returns 404. Removed, and the 3 C's article is cited instead. GOV.UK link moved. Content audit article kept. | [Content Inventory and Auditing 101](https://www.nngroup.com/articles/content-audits/) |
| Material Design writing | KEEP (not added) | Checked. Outside the sources this skill is built on, so no rules were added. | [Material 3 content design](https://m3.material.io/foundations/content-design/overview) |

## Contents lists

Every resource over 100 lines now has a contents list under its title.
