# Sources

Checked 2026-12-29. Earlier passes: 2026-12-17, 2026-10-24.

## Review record, 2026-12-29

Where this disagrees with anything further down, this one is right.

| Section | Was | Now | Source, or what was run |
| --- | --- | --- | --- |
| destinations.md, Teams | Use the code snippet button | Three backticks | [Send code snippets](https://support.microsoft.com/en-us/teams/chat/send-code-snippets-in-a-message-in-microsoft-teams): none can be created after 30 May 2025. [Use code blocks](https://support.microsoft.com/en-us/teams/chat/use-code-blocks-in-microsoft-teams): desktop only, and mobile wraps lines |
| destinations.md, commits | `--cleanup=verbatim` keeps `#` lines | `--cleanup=scissors` | Ran all five modes through an editor on git 2.56.1. `verbatim` and `whitespace` left git's help text in the commit |
| destinations.md, YAML | `key: \|` keeps every space | `key: \|2` | [YAML 1.2.2, 8.1.1.1](https://yaml.org/spec/1.2.2/#8111-block-indentation-indicator). With `\|`, yaml 2.9.1 and js-yaml 5.6.2 fail when a later line is indented less than the first, and drop the left margin when none is. Both are exact with `\|2` |
| destinations.md, Python | One warning text | Text for 3.12 and for 3.14 | Ran on 3.12.16, 3.14.10 and 3.15.2 |
| destinations.md, C++ comment | Pointed at the wrong line | Points at the line that ends in `\` | g++ 12.2 `-Wall`: FAIL gives `-Wcomment` and `depth` undeclared, PASS compiles clean |
| destinations.md, CLI output | `LANG` or `LC_ALL` only | Windows checks `WT_SESSION` | Both are empty in PowerShell 7 on Windows 11. [Terminal source](https://github.com/microsoft/terminal/blob/main/src/cascadia/TerminalConnection/ConptyConnection.cpp) sets it, [is-unicode-supported](https://github.com/sindresorhus/is-unicode-supported/blob/main/index.js) reads it |
| pictures.md, jp2a | `--invert` for a dark terminal | `--invert` for a light background | [options.c](https://github.com/Talinx/jp2a/blob/master/src/options.c): `invert = 1` by default and `--background=dark` sets the same. Ran 1.1.1 on a black to white gradient. Its own help text says the opposite |
| pictures.md, chafa | `--symbols ascii` | Adds `-f symbols -c none --dither ordered` | [chafa manual](https://hpjansson.org/chafa/man/). Ran 1.12.4 and 1.18.3 on a gradient. The old command printed colour codes. `-c none` alone gave two tones, because dithering is off by default for text. With `--dither ordered` the shades came back |
| glyphs.md, box lines | All Ambiguous | Half lines and double dashes are Neutral | `EastAsianWidth.txt`: U+254C to U+254F and U+2574 to U+257F |
| glyphs.md, iTerm2 | Older setting name | "Ambiguous characters are double-width" | [iTerm2 docs](https://iterm2.com/documentation-preferences-profiles-text.html) |
| SKILL.md, Scripts | Only `<` | A PowerShell line | `<` is a parse error in 5.1 and 7.7.1. 5.1 piped `┌─┐` as `???` and the checker said ok |
| `check.mjs` | Skipped a fence that was never closed, or inside a list item or quote. Inline code in 3 backticks at the start of a line opened a fence. No warning on flag emoji | All handled | [CommonMark 0.31.2, fenced code blocks](https://spec.commonmark.org/0.31.2/#fenced-code-blocks). Bad drawings passed before the fix. Against commonmark.js 0.31.2 it finds the same fences in 421 real markdown files, 15 of them nested, and in about 99% of 80,000 scrambled ones |
| `chart.mjs` | `Build=1,200` drew 200, and so did a tab, space or comma in place of `=`. Values under 0.005 printed as 0 | 1200 after `=` or a tab. A line that reads two ways, like `Day 1,200`, is an error. Two significant digits under 1 | Ran it |
| `layout.mjs` | `\|` in a cell broke a markdown table | Escaped | [GFM, tables](https://github.github.com/gfm/#tables-extension-) |
| `art.mjs mirror` | Heavy and double corners and `╱ ╲` not swapped | Swapped | Ran it. The checker did not catch the bad half |
| `width.mjs` | Hangul split into parts (some file names) counted up to double | Vowels and finals count 0 | [wcwidth.c](https://www.cl.cam.ac.uk/~mgk25/ucs/wcwidth.c) for U+1160 to U+11FF, [wcwidth's zero table](https://github.com/jquast/wcwidth/blob/master/wcwidth/table_zero.py) for that and U+D7B0 to U+D7FB. string-width 9.0.0 agrees on whole syllables, but counts a lone vowel or final as 1 |

Each script fix has a test in `reviews/ascii-art/checks/check-skill.mjs` that failed before it.

Right as written, and now proven:

- **Node 22.** `check-skill.mjs` passes on 22.23.5 (Linux), 22.24.0 and 26.12.1 (Windows). [Release schedule](https://github.com/nodejs/Release/blob/main/schedule.json): 22 is supported until 2027-04-30.
- **Unicode 18.0.** Released: the [version page](https://www.unicode.org/versions/Unicode18.0.0/) hides its beta notice and UAX #11 revision 46 (2026-07-31) is approved. The width tables rebuild byte for byte from today's file.
- **WCAG 2.2.** The definition of non-text content does say "This includes ASCII art (which is a pattern of characters)". The last pass missed it.
- **GCC.** The `-Wcomment` entry covers backslash-newline in a `//` comment. [Clang](https://clang.llvm.org/docs/DiagnosticsReference.html) lists `multi-line // comment` under it.
- **Drawings.** 72 mazes have one path between any two cells and the marked way is it. The sudoku has one solution. The heart code prints the heart. All 119 characters in the checker's stroke table match their Unicode names. The Mermaid sample parses in 13.0.0.
- **Commands.** `tree`, `figlet`, `toilet` and `cal` ran on Debian. `npx skills add` installs the skill (CLI 1.13.1).

The 11 failures seen on Windows came from an old checkout with CRLF files, made before `.gitattributes`. The scripts were right. The check compared raw text, so it now reads CRLF as LF.

## Review record, 2026-12-17

| Section | Decision | Source and date checked | Note |
| --- | --- | --- | --- |
| SKILL.md, Scripts line | REVISE | [Node.js previous releases](https://nodejs.org/en/about/previous-releases), 2026-12-17 | Node 18 (EOL) and Node 20 (EOL) are out of support. Minimum set to Node 22. The scripts were run on Node 26 only; Node 22 was not tested. |
| README.md, Scripts line | REVISE | same as above, 2026-12-17 | Same change. |
| README.md, Last verified | REVISE | this file, 2026-12-17 | |
| resources/text-art.md, Spinners | REVISE | [sindresorhus/cli-spinners `spinners.json`](https://github.com/sindresorhus/cli-spinners/blob/main/spinners.json), 2026-12-17 | `grow` is not a key. The frames are `growVertical`. The scrolling-dots spinner is `simpleDotsScrolling`, and its frames end with a blank frame that was missing. `dots`, `line` and `circleHalves` frames match. |
| Specs: Unicode width table | KEEP | [Unicode UCD, EastAsianWidth.txt](https://www.unicode.org/Public/UCD/latest/ucd/EastAsianWidth.txt), header `EastAsianWidth-18.0.0.txt`, date 2026-06-29, 2026-12-17 | `width.mjs` says 18.0.0 and matches. The cached [Unicode 18.0.0 versions page](https://www.unicode.org/versions/Unicode18.0.0/) still reads as beta, so final release status is not confirmed here. The table version is correct either way. |
| Specs: UAX #11 | KEEP | [UAX #11](https://www.unicode.org/reports/tr11/), 2026-12-17 | Not re-read in full. Used only for the ambiguous-width rule. |
| Specs: CommonMark | KEEP | [spec.commonmark.org](https://spec.commonmark.org/), 2026-12-17 | Latest is still 0.31.2 (2024-01-28). The changelog has no newer entry. |
| Specs: GitHub diagrams | KEEP | [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), 2026-12-17 | Page lists four syntaxes: mermaid, geojson, topojson, stl. The page is undated. |
| Specs: WCAG 2.2 | KEEP | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 2026-12-17 | W3C Recommendation, 12 December 2024. No newer 2.x version found. |
| Specs: WCAG non-text sentence | REVISE | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 2026-12-17 | The "This includes ASCII art" sentence was not found in the text read. It appeared only in a 2024 mailing-list quote. The claim now rests on H86, not on that sentence. |
| Specs: H86 | KEEP | [H86](https://www.w3.org/WAI/WCAG22/Techniques/html/H86), updated 12 January 2026, 2026-12-17 | Examples 3 (`role="img"`, `aria-label`) and 4 (figure with caption and skip link) confirmed. |
| Specs: git-commit cleanup | KEEP | [git-commit](https://git-scm.com/docs/git-commit), 2026-12-17 | Default is `strip` when the message is edited, `whitespace` otherwise. Confirmed. |
| Specs: cppreference phase 2 | REVISE | [cppreference: translation phases](https://en.cppreference.com/w/cpp/language/translation_phases), 2026-12-17 | Phase 2 joins a backslash-ended line with the next. Comments are replaced in phase 3, so the join happens before comment removal. The earlier wording credited phase 2 with the comment step. |
| Specs: GCC -Wcomment | KEEP | [GCC warning options](https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html), 2026-12-17 | `-Wcomment` is in the `-Wall` list (confirmed). The sentence on backslash-newline in `//` comments was not reached in the text read. It matches the GCC manual's known wording, so it stays, with this caveat. |
| Specs: Python 3.12 | KEEP | [Python 3.12 What's New](https://docs.python.org/3/whatsnew/3.12.html), 2026-12-17 | Confirmed: invalid escapes raise `SyntaxWarning` (was `DeprecationWarning`). |
| Prior art: cli-spinners | REVISE | as above, 2026-12-17 | Five entries still. Key names corrected (see the Spinners row above). |
| Prior art: drawille | REVISE | [asciimoo/drawille](https://github.com/asciimoo/drawille), 2026-12-17 | Repo is live. The README does not describe a 2 by 4 grid. Its About text says "Pixel graphics in terminal with unicode braille characters", which is the only claim now cited. The dot layout is sourced to the Unicode Braille Patterns block. |
| Prior art: webreactiva ascii-flow | KEEP | [webreactiva/skills](https://github.com/webreactiva/skills), 2026-12-17 | Repo live, `skills/engineering/ascii-flow/SKILL.md` present. |
| Prior art: jasnell | KEEP | [jasnell/opencode-skill-ascii-art-diagrams](https://github.com/jasnell/opencode-skill-ascii-art-diagrams), 2026-12-17 | Repo live. |
| Not taken: joonakim/glyph | KEEP | [joonakim/glyph](https://github.com/joonakim/glyph), 2026-12-17 | Still returns 404. Not cited. |

## Specs and docs

| Source | Read | Used for |
| --- | --- | --- |
| Unicode 18.0 [EastAsianWidth.txt](https://www.unicode.org/Public/UCD/latest/ucd/EastAsianWidth.txt) (dated 2026-06-29) | whole file, by script | `scripts/width.mjs` is generated from it by `reviews/ascii-art/gen-width-tables.mjs`. The width of every character named in glyphs.md was looked up in it. Finding: most box lines, arrows, triangles and blocks are Ambiguous. Half lines, double dashes, Braille, `░`, `▐`, `► ◄`, chess and dice are Neutral. |
| [UAX #11 East Asian Width](https://www.unicode.org/reports/tr11/), revision 46 | definitions and recommendations | Ambiguous characters are wide in East Asian contexts and narrow otherwise, and narrow when the context is unknown. Basis for "1 cell in most terminals, 2 in CJK-wide ones". |
| [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/) | fenced code blocks, backslash escapes, tabs, setext headings, thematic breaks | Why art must be fenced, why `\` and `_` vanish outside a fence, why `---` under text makes a heading. `check.mjs` follows its fence rules. |
| [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) | page | GitHub renders Mermaid, GeoJSON, TopoJSON and ASCII STL in fenced blocks. Basis for the Mermaid advice. |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/), non-text content, 1.1.1 | Recommendation (12 December 2024) | Non-text content needs a text alternative under 1.1.1. The definition of non-text content names ASCII art, and H86 below shows how. |
| [W3C technique H86](https://www.w3.org/WAI/WCAG22/Techniques/html/H86) | examples 3 and 4 | `role="img"` with `aria-label` on the element holding the art, or a caption before it with a skip link. |
| [node.js previous releases](https://nodejs.org/en/about/previous-releases) | status table | Node 18 and 20 are EOL. 22 is the oldest supported line, until 2027-04-30. Basis for "Node 22 or newer". |
| [git-commit](https://git-scm.com/docs/git-commit), `--cleanup` | modes | `strip` removes `#` commentary and is the default when the message is edited. `whitespace` keeps it and is the default otherwise. `verbatim` changes nothing. `scissors` keeps `#` lines and drops git's help text. |
| [cppreference: phases of translation](https://en.cppreference.com/w/cpp/language/translation_phases) | phases 2 and 3 | Phase 2 joins a line ending in a backslash with the next. Comments are replaced in phase 3, after the join. Reproduced with `clang++ -Wall`: the next line became part of the comment and the variable was undeclared. |
| [GCC warning options](https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html), `-Wcomment` | entry | Warns on backslash-newline in a `//` comment, and `-Wall` turns it on. |
| [Python 3.12 What's New](https://docs.python.org/3/whatsnew/3.12.html) | invalid escape sequences | Unknown escapes like `\_` raise `SyntaxWarning`, a `SyntaxError` later. Reproduced on 3.12, 3.14 and 3.15. The text changed in 3.14. |

## Prior art

| Source | Read | Used for |
| --- | --- | --- |
| [webreactiva/skills](https://github.com/webreactiva/skills) `skills/engineering/ascii-flow/SKILL.md` | in full | The centre formula and odd box widths, boxes before connectors, spaces never tabs, one line weight per drawing. |
| [jasnell/opencode-skill-ascii-art-diagrams](https://github.com/jasnell/opencode-skill-ascii-art-diagrams) `SKILL.md` | tools section and phase headings | The plan, draw, verify loop, and the idea of a verifier script. `check.mjs` is a new Node version with different checks. |
| [sindresorhus/cli-spinners](https://github.com/sindresorhus/cli-spinners) `spinners.json` | 5 entries | Frames for dots, line, circleHalves, growVertical and simpleDotsScrolling in text-art.md. |
| [asciimoo/drawille](https://github.com/asciimoo/drawille) | About text | The idea of pixel graphics in a terminal with Braille characters. The dot bit order in `chart.mjs` and `art.mjs` follows the Unicode Braille Patterns block, not this repo. |

## Not taken

- The earlier draft of this skill (`diagramming`) said only symbols like `★ ●` go wide in CJK terminals. The width table shows most box lines are Ambiguous too, so the warning covers them as well.
- ascii-flow says box-drawing characters are single-cell everywhere. Most are Ambiguous in Unicode 18.0, so this skill says 1 cell in most terminals instead.
- jasnell's skill requires a fixed workflow for every diagram and asks the model to confirm each step. This skill keeps the loop but lets the checker decide when a drawing is done.
- Two sources the earlier draft listed: `joonakim/glyph` returns 404, and `whoamihealay/whiteboard` and `marcoskichel/empire` were not read for this version, so they are not cited.

## Not claimed

- `check.mjs` checks vertical alignment, characters and width. It does not judge whether a drawing is clear, check horizontal lines for gaps, or understand labels. A clean result means "lined up", not "good".
- `check.mjs --all` reads a few odd files differently from CommonMark. It checks fences inside HTML comments, and it can misread a list item that is empty, or one that starts right under a paragraph with a number other than 1.
- Terminal behaviour (iTerm2 and GNOME Terminal ambiguous-width settings, Gmail showing plain text in a proportional font, old Windows consoles) comes from those products' settings and common use. It was not tested on every version.
- The convention of keeping an ASCII artist's initials is community practice, not a rule from a standards body.
- Every picture in pictures.md was drawn for this skill. The kaomoji, one-line art and hangman stages are old, unsigned folk pieces in wide use.
- UAX #11 says its widths are not meant for terminals without case-by-case tailoring. The tables here are a good guess at what a terminal does, not a promise.
- Not checked on 2026-12-29: Gmail's plain-text font (no current Google page found), the iTerm2 and GNOME Terminal settings in the apps themselves (their docs were read), Clang (docs only), and how Teams, Slack and Discord draw a block (their help pages were read).
