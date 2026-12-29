<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.svg" />
    <img src="./assets/banner-light.svg" width="100%" alt="claude-skills: skills for developers who ship with AI agents. Catch what your agent misses: stale APIs, weak tests, security holes, broken accessibility." />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/LeahyCC/claude-skills/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/LeahyCC/claude-skills/validate.yml?branch=main&label=checks" alt="Checks" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

**Skills for developers who ship with AI agents.**

Your agent writes code that looks right. These skills help it catch what it misses: stale APIs, weak tests, security holes and broken accessibility. Each one lists the sources it was checked against, and when.

They work in Claude Code, Codex, Cursor and 30+ other agents.

## Install

```bash
npx skills add LeahyCC/claude-skills@wcag-accessibility
```

Swap in any skill name from the list below. The [`skills`](https://github.com/vercel-labs/skills) installer puts it where your agent looks, and it covers Cursor, Codex, Gemini CLI, Grok and the rest.

Every skill at once:

```bash
npx skills add LeahyCC/claude-skills --skill "*"
```

<details>
<summary><b>Claude Code</b></summary>

From a terminal, one skill:

```bash
claude plugin install webgpu --marketplace LeahyCC/claude-skills
```

Every skill:

```bash
claude plugin install leahycc-skills --marketplace LeahyCC/claude-skills
```

Inside Claude Code, the same two:

```text
/plugin install webgpu --marketplace LeahyCC/claude-skills
```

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

<details>
<summary><b>GitHub CLI</b></summary>

One skill, into the current project:

```bash
gh skill install LeahyCC/claude-skills wcag-accessibility --agent claude-code
```

Every skill:

```bash
gh skill install LeahyCC/claude-skills --all --agent claude-code
```

Change `claude-code` to `cursor`, `codex`, `gemini-cli`, `grok` or [another agent](https://cli.github.com/manual/gh_skill_install). Add `--scope user` to install for every project. `gh skill` is in preview and needs GitHub CLI 2.90 or later.

</details>

<details>
<summary><b>Codex</b></summary>

Every skill, as a plugin:

```bash
codex plugin marketplace add LeahyCC/claude-skills
```

```bash
codex plugin add leahycc-skills@leahycc-skills
```

For one skill, use `npx skills` or `gh skill`. Codex will install a single skill from the marketplace, but it doesn't load it.

</details>

<details>
<summary><b>Gemini CLI</b></summary>

One skill:

```bash
gemini skills install https://github.com/LeahyCC/claude-skills.git --path skills/webgpu
```

</details>

<details>
<summary><b>Grok</b></summary>

Every skill, as a plugin:

```bash
grok plugin install LeahyCC/claude-skills
```

For one skill, use `npx skills` or `gh skill`.

</details>

## Skills

### Build

| Skill | Use it for |
| --- | --- |
| [nextjs-app-router](./skills/nextjs-app-router/) | Next.js 16 App Router: Server Components, caching, routing, proxy, migration |
| [react-performance](./skills/react-performance/) | Slow React: profiling, re-renders, bundles, Web Vitals, React Compiler |
| [spa-performance](./skills/spa-performance/) | Main thread and frame time: workers, virtual lists, editors, grids, streams |
| [typescript-safety](./skills/typescript-safety/) | Making TS 6 and 7 catch more bugs: tsconfig past strict, narrowing, the TS 7 upgrade |
| [tailwind-design-system](./skills/tailwind-design-system/) | A design system on Tailwind v4: tokens, themes, contrast, component APIs |
| [wcag-accessibility](./skills/wcag-accessibility/) | WCAG 2.2 AA with React, Next.js and Tailwind examples |
| [webgpu](./skills/webgpu/) | WebGPU and WGSL: setup, buffers, shaders, pipelines, compute, device loss |
| [rust-correctness](./skills/rust-correctness/) | Rust that compiles, passes Clippy and tests, and is current for 1.101 and edition 2024 |

### Test and secure

| Skill | Use it for |
| --- | --- |
| [test-strength](./skills/test-strength/) | Finding out if your tests would catch a real bug: planted bugs, property tests, workflows |
| [react-testing](./skills/react-testing/) | Component tests with Vitest, Testing Library and MSW that don't flake |
| [gotchas](./skills/gotchas/) | Bugs that pass typecheck and tests: HTML 200s, swallowed catches, false-green tests |
| [api-security](./skills/api-security/) | OWASP API Top 10 for Next.js APIs, including AI tool calls |
| [llm-agent-security](./skills/llm-agent-security/) | Agents that read untrusted content or hold real credentials |

### Write

| Skill | Use it for |
| --- | --- |
| [code-readability](./skills/code-readability/) | Code a cold reader can follow: names, units, magic numbers, nesting |
| [plain-docs](./skills/plain-docs/) | READMEs and guides cut to what the reader needs |
| [ux-copy](./skills/ux-copy/) | Buttons, errors, empty states, confirmations and tone |
| [prompt-rewrite](./skills/prompt-rewrite/) | Turning a thin coding prompt into one an agent can finish |
| [ascii-art](./skills/ascii-art/) | Text diagrams, tables, banners and mazes, with scripts that do the counting |

### Launch and set up

| Skill | Use it for |
| --- | --- |
| [seo](./skills/seo/) | Search and AI search for Next.js: metadata, sitemaps, JSON-LD, llms.txt |
| [product-marketing](./skills/product-marketing/) | Positioning, discovery, go-to-market, metrics and copy |
| [promo-video](./skills/promo-video/) | A launch film of your real app, cut to the beat, plus thumbnail and listing assets |
| [repo-agent-setup](./skills/repo-agent-setup/) | One AGENTS.md for Claude Code, Codex, Copilot, Gemini CLI and Cursor, plus hooks for hard rules |

## How they are checked

- **Sources.** Each skill has a `SOURCES.md` that says which page backs each claim and when it was read.
- **Examples.** For some skills, CI compiles or runs the code on every pull request. For the rest, `SOURCES.md` says what was run by hand and what was not.
- **No dependencies.** Skills are plain markdown. The few helper scripts use only Node built-ins.

## Contributing

[Open an issue](https://github.com/LeahyCC/claude-skills/issues/new) with the idea first. The bar and the steps are in [CONTRIBUTING.md](./CONTRIBUTING.md). Questions go in [Discussions](https://github.com/LeahyCC/claude-skills/discussions).

## License

[MIT](./LICENSE)
