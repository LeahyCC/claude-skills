# rust-correctness

Getting agent-written Rust to compile, pass Clippy and tests, and be current for stable Rust 1.100 and edition 2024. A loop the agent runs to prove its work, the errors agents hit most (names and paths, traits and types, borrows), error handling, escape hatches, Tokio async, edition 2024, what std now covers, Cargo features and lints, and tests.

WGSL and browser WebGPU are in [webgpu](../webgpu/). Naming and magic numbers are in [code-readability](../code-readability/). Hooks and AGENTS.md are in [repo-agent-setup](../repo-agent-setup/). Silent failures in any language are in [gotchas](../gotchas/), and the Rust forms of them (`let _ =`, `.ok()`, `unwrap`) are here. Security review of a Rust web API has no skill here yet: [api-security](../api-security/) is for Next.js.

## Install

```bash
npx skills add LeahyCC/claude-skills@rust-correctness
```

Or inside Claude Code:

```text
/plugin install rust-correctness --marketplace LeahyCC/claude-skills
```

## What it does

Use it when you write, fix or review Rust, when `cargo check`, `clippy` or `test` fails, when you edit lints or features in `Cargo.toml`, or when a crate moves to edition 2024. The entry file is a procedure and a symptom table keyed on error codes and error text. Each resource owns one topic, with FAIL and PASS samples, and a "use when / not when" where a pattern has limits. Each section names the page it rests on, or says it is judgement.

Two ideas run through it. The toolchain is the oracle, not the model's memory: read the API in the version the project locks, and run `cargo check` before saying something compiles. And a green build is not a finished task: stubs, silenced lints and weakened tests all compile, so the agent sweeps its own diff before it reports.

Every Rust sample is compiled in CI as its own crate, with Clippy 0.1.100 on Rust 1.100.1, under the lint baseline the skill itself recommends. A sample with no marker must compile with no error and no warning. A sample marked as failing must fail with the error code, lint or message it names. A further set of probe samples under [reviews](../../reviews/rust-correctness/) backs the table rows that a compiler can prove. Version numbers and command output are not compiled: they were read from the release notes or run by hand, and [SOURCES.md](./SOURCES.md) says which.

Rules that rest on judgement and not on an official page are labelled "Judgement". The model tasks that would show how much the skill changes an agent's behaviour are written and have not been run.

Version 0.1.0. 11 resources.

## Coverage

| File | Topics |
| --- | --- |
| [verification.md](./resources/verification.md) | The project's own commands, what to read before the first edit, `cargo check` after each edit, the gate and what each command does not cover, conditional checks (Miri, semver, audit) without triggering a download, the diff sweep, the report, slow builds, denying warnings, JSON output |
| [names-and-paths.md](./resources/names-and-paths.md) | E0432, E0433, E0425, E0603 and E0599 for a method that is not there or a trait out of scope, taking the compiler's suggestion, reading the API of the locked crate version, adding a dependency, Cargo features that hide items, modules, macros, std paths that are invented or outdated |
| [traits-and-types.md](./resources/traits-and-types.md) | E0277, E0308, E0282, E0283, E0038, E0117, E0004, reading a long E0277, common mismatches, exhaustive matches, generics or `impl Trait` or `dyn`, `Send` and `Sync` across threads, the orphan rule, derives, conversions |
| [ownership-and-lifetimes.md](./resources/ownership-and-lifetimes.md) | A FAIL and PASS pair for each common borrow error (E0382, E0499, E0502, E0505, E0507, E0515, E0597, E0373, E0521, E0106), signatures that avoid the fight, when a clone is right, lifetimes and `'static`, sharing and locking outside async |
| [errors-and-panics.md](./resources/errors-and-panics.md) | `Result` or panic, `unwrap` and `expect` and what replaces them, the `?` operator, library error types by hand and with thiserror, application errors with anyhow, swallowed errors, panics nobody wrote |
| [escape-hatches.md](./resources/escape-hatches.md) | A ranking of the hatches by damage, `#[allow]` and `#[expect]`, warnings your own change caused, `as` casts, stubs, what `unsafe` permits, `// SAFETY:` and `# Safety`, safer tools before `transmute` and raw pointers, a search to find them in a tree |
| [async.md](./resources/async.md) | Blocking inside async, `Send` and `'static` for spawned tasks, which mutex, cancellation and `select!`, tasks and shutdown, async fn in traits (private, public, `dyn`), async closures and recursion, runtime entry points and channels. Uses Tokio. |
| [edition-2024.md](./resources/edition-2024.md) | What edition 2024 made a hard error, a warning or a silent behaviour change, what needs the edition and what only needs a newer compiler, what changed after it shipped, migrating when asked |
| [std-replacements.md](./resources/std-replacements.md) | Checking `rust-version` first, crates std now covers, workarounds the language now covers, Cargo and tooling, what std still does not cover, what is still unstable |
| [toolchain-and-lints.md](./resources/toolchain-and-lints.md) | `rust-version` and `rust-toolchain.toml`, workspaces, Cargo features and unification, lint levels, the `[lints]` table, Clippy groups, the lint baseline, optional extras, `clippy.toml`, rustfmt, what not to do |
| [testing.md](./resources/testing.md) | Where tests live and what each kind sees, doc tests, narrow runs, tests sharing one process, assertions, `unwrap` in tests, async tests, tests that prove nothing |

11 resource files.

## What's different

| A common rule | This skill |
| --- | --- |
| A list of rules to remember | A loop to run, and a report that names every command and its result |
| "Use `LazyLock`" or "use `lazy_static`", with no version | Each replacement names the Rust version it needs, and the agent reads `rust-version` first |
| "async-trait is no longer needed" | Native `async fn` for private traits, a `Send` bound for public ones, boxing or async-trait for `dyn` |
| "Never `unwrap`", "never `clone`" | Each rule says when it does not apply, and judgement is labelled as judgement |
| Start with the borrow checker | Start with reading the real API and unresolved names, then traits and types, then borrows |
| Edition 2021 syntax | Edition 2024: what the old form does now, with the exact error |

Checked sources and how the samples were tested are in [SOURCES.md](./SOURCES.md).

## License

[MIT](../../LICENSE)
