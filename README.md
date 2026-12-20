<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.svg" />
    <img src="./assets/banner-light.svg" width="100%" alt="claude-skills: skills for coding agents, checked against the source. Every claim dated. Examples run in CI." />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/LeahyCC/claude-skills/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/LeahyCC/claude-skills/validate.yml?branch=main&label=checks" alt="Checks" /></a>
  <a href="#skills"><img src="https://img.shields.io/badge/skills-21-e8875f" alt="21 skills" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

<p align="center">
  <b>21 skills for Claude Code, Codex, Cursor and 30+ other agents.</b><br />
  Each one is checked against the spec, docs and release notes it covers, with the date it was checked.
</p>

---

## Install in one minute

```bash
npx skills add LeahyCC/claude-skills@wcag-accessibility
```

Swap in any skill name from the [list below](#skills). The [`skills`](https://github.com/vercel-labs/skills) installer puts it where your agent looks.

<details>
<summary><b>Claude Code plugin, all skills at once, and slash commands</b></summary>

Inside Claude Code, one skill:

```text
/plugin install webgpu --marketplace LeahyCC/claude-skills
```

Every skill:

```text
/plugin install leahycc-skills --marketplace LeahyCC/claude-skills
```

On Claude Code older than 2.1.275, add the marketplace first with `/plugin marketplace add LeahyCC/claude-skills`, then run `/plugin install webgpu@leahycc-skills`.

The `/code-review` command is a file you copy into the project:

```bash
mkdir -p .claude/commands
curl -sL https://raw.githubusercontent.com/LeahyCC/claude-skills/main/.claude/commands/code-review.md \
  -o .claude/commands/code-review.md
```

</details>

## Why checked matters

Docs change after a model has learned them. In December 2026 I re-read every skill here against its current sources, and some of it was wrong:

| Area | What the skill said | What the source says | Fix |
| --- | --- | --- | --- |
| Next.js | An `opengraph-image` file beats the page's metadata | The page's own `openGraph.images` wins | [#51](https://github.com/LeahyCC/claude-skills/pull/51) |
| WCAG | 2.2.1 Timing Adjustable has a security exception | It has three exceptions. Security is not one | [#62](https://github.com/LeahyCC/claude-skills/pull/62) |
| SEO | An hreflang example listing only the other languages | Every version must list itself and all the others, or Google ignores the tags | [#56](https://github.com/LeahyCC/claude-skills/pull/56) |
| React | Use the `recommended-latest` lint preset for the React Compiler | `recommended` has the compiler rules. `-latest` adds experimental ones | [#52](https://github.com/LeahyCC/claude-skills/pull/52) |
| TypeScript | TS 7.1 is in beta | 7.1.2 shipped the day of the review | [#54](https://github.com/LeahyCC/claude-skills/pull/54) |
| WebGPU | Its WGSL check passed | On Windows it found zero shaders and passed anyway. It now fails on zero | [#58](https://github.com/LeahyCC/claude-skills/pull/58) |

That review took 22 pull requests ([#51](https://github.com/LeahyCC/claude-skills/pull/51) to [#72](https://github.com/LeahyCC/claude-skills/pull/72)). Each skill's `SOURCES.md` lists what was checked, against which page, on which date.

## Skills

### Build the frontend

| Skill | Use it for |
| --- | --- |
| [nextjs-app-router](./skills/nextjs-app-router/) | Next.js 16 App Router: Server Components, caching, routing, proxy, migration |
| [react-performance](./skills/react-performance/) | Slow React: profiling, re-renders, bundles, Web Vitals, React Compiler |
| [react-testing](./skills/react-testing/) | Component tests with Vitest, Testing Library and MSW that don't flake |
| [typescript-safety](./skills/typescript-safety/) | Making TS 6 and 7 catch more bugs: tsconfig past strict, narrowing, the TS 7 upgrade |
| [tailwind-design-system](./skills/tailwind-design-system/) | A design system on Tailwind v4: tokens, themes, contrast, component APIs |
| [wcag-accessibility](./skills/wcag-accessibility/) | WCAG 2.2 AA with React, Next.js and Tailwind examples |
| [spa-performance](./skills/spa-performance/) | Main thread and frame time: workers, virtual lists, editors, grids, streams |
| [webgpu](./skills/webgpu/) | WebGPU and WGSL: setup, buffers, shaders, pipelines, compute, device loss |

### Write Rust

| Skill | Use it for |
| --- | --- |
| [rust-correctness](./skills/rust-correctness/) | Rust that compiles, passes Clippy and tests, and is current for 1.100 and edition 2024 |

### Ship it safely

| Skill | Use it for |
| --- | --- |
| [api-security](./skills/api-security/) | OWASP API Top 10 for Next.js APIs, including AI tool calls |
| [llm-agent-security](./skills/llm-agent-security/) | Agents that read untrusted content or hold real credentials |
| [gotchas](./skills/gotchas/) | Bugs that pass typecheck and tests: HTML 200s, swallowed catches, false-green tests |

### Get found and launch

| Skill | Use it for |
| --- | --- |
| [seo](./skills/seo/) | Search and AI search for Next.js: metadata, sitemaps, JSON-LD, llms.txt |
| [product-marketing](./skills/product-marketing/) | Positioning, discovery, go-to-market, metrics and copy |
| [promo-video](./skills/promo-video/) | A launch film of your real app, cut to the beat, plus thumbnail and listing assets |

### Write clearly

| Skill | Use it for |
| --- | --- |
| [ux-copy](./skills/ux-copy/) | Buttons, errors, empty states, confirmations and tone |
| [plain-docs](./skills/plain-docs/) | READMEs and guides cut to what the reader needs |
| [code-readability](./skills/code-readability/) | Code a cold reader can follow: names, units, magic numbers, nesting |
| [prompt-rewrite](./skills/prompt-rewrite/) | Turning a thin coding prompt into one an agent can finish |

### Set up the agents

| Skill | Use it for |
| --- | --- |
| [repo-agent-setup](./skills/repo-agent-setup/) | One AGENTS.md for Claude Code, Codex, Copilot, Gemini CLI and Cursor, plus hooks for hard rules |

### Just for fun

| Skill | Use it for |
| --- | --- |
| [ascii-art](./skills/ascii-art/) | Text diagrams, tables, banners and mazes, with scripts that do the counting |

## How a skill stays correct

```mermaid
flowchart LR
  A[A release or<br/>spec changes] --> B[Re-read the<br/>official page]
  B --> C[Fix the skill,<br/>cite the page]
  C --> D[Date it in<br/>SOURCES.md]
  D --> E[CI runs<br/>the examples]
  E --> F[Merged]
```

Each claim links the page it came from. A blog post only fills a gap when no official source covers it.

Nine skills have checks that run on every pull request. TypeScript samples compile on three compiler versions, Rust samples compile under Clippy on a pinned toolchain, WGSL shaders compile with naga, and the React test examples actually run.

Skills are plain markdown. The few helper scripts use only Node built-ins, so you install nothing else. Most examples show the broken version first and the fix right after it.

## Contributing

The bar is in [CONTRIBUTING.md](./CONTRIBUTING.md): cite the spec, cover the domain, include examples that run.

1. [Open an issue](https://github.com/LeahyCC/claude-skills/issues/new) with the proposal.
2. Agree the scope.
3. Add `skills/<name>/` with `SKILL.md`, `README.md`, `SOURCES.md` and any `resources/`.
4. Open a PR and add a row to the list above.

Questions go in [Discussions](https://github.com/LeahyCC/claude-skills/discussions).

## License

[MIT](./LICENSE)
