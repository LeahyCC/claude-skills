# Verification loop

The commands an agent runs so that it can prove its Rust work instead of claiming it. Run them in this order. Every line in the final report must trace back to a command that ran in this session.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- The loop
- Find the project's own commands
- Before the first edit
- After each edit
- The gate
- Conditional checks
- Stub sweep
- The report
- Slow builds
- Denying warnings
- Machine-readable output
- What is measured and what is judgement
- Checklist

## The loop

| Step | Do | It proves |
| --- | --- | --- |
| 1 | Find the project's own commands | You run what CI runs |
| 2 | Read `Cargo.toml`, `rust-toolchain.toml`, `Cargo.lock`, `rustc --version` | Which edition, Rust version, features and dependency versions apply |
| 3 | Run the gate once, before editing. On a large workspace, for the crates you will touch | Which failures were there before you |
| 4 | Look up the API in the locked crate version | The name you are about to call exists |
| 5 | For a bug: write the test and watch it fail | The test can fail |
| 6 | `cargo check -p <crate>` after each edit | The change compiles |
| 7 | `cargo test -p <crate> <name>`, then wider | The change does what it should |
| 8 | The gate | Formatting, lints and every test |
| 9 | Conditional checks | Unsafe code, public API, dependencies |
| 10 | Stub sweep over your own diff | Nothing was left unfinished or silenced |
| 11 | The report | A reader can see what was and was not checked |

Judgement: the order is team practice. What each command covers comes from the tool docs.

Source: [cargo check](https://doc.rust-lang.org/stable/cargo/commands/cargo-check.html), [cargo test](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html)

## Find the project's own commands

Judgement: the project's commands beat the defaults in this file. They carry the right feature set, flags and toolchain. Use the defaults only when the project has none.

| Look in | It holds |
| --- | --- |
| `.github/workflows/*.yml` or other CI config | The exact commands and feature flags a change must pass |
| `justfile`, `Makefile`, an `xtask` crate | Wrapped commands such as `just check` or `cargo xtask ci` |
| `.cargo/config.toml` | `[alias]` commands, `[build]` flags, a default target |
| `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` | Rules for agents and contributors |

```bash
ls .github/workflows justfile Makefile xtask .cargo/config.toml AGENTS.md CLAUDE.md CONTRIBUTING.md 2>/dev/null
grep -nE 'cargo|just |make ' .github/workflows/*.yml
```

Source: [Configuration](https://doc.rust-lang.org/stable/cargo/reference/config.html)

## Before the first edit

```bash
export RUSTUP_AUTO_INSTALL=0   # this shell only: a missing toolchain is an error, not a download
cat rust-toolchain.toml rust-toolchain 2>/dev/null
rustc --version && cargo --version
grep -nE '^(edition|rust-version)|^\[(workspace|features|lints)' Cargo.toml
cargo metadata --format-version 1 --no-deps \
  | grep -oE '"(manifest_path|edition|rust_version)":("[^"]*"|null)' \
  | awk '/manifest_path/ { path = $0; getline edition; getline rust; print path, edition, rust }'
git status --short
```

- The `cargo metadata` line prints one row per package: its manifest, its edition and its `rust-version`. It resolves values a member inherits with `edition.workspace = true`. The `grep` on `Cargo.toml` does not.
- Judgement: leave `edition` and `rust-version` alone in an existing crate unless the task asks for the change.
- `rust-toolchain.toml` picks the toolchain for plain `cargo`. `cargo +stable` overrides the file, so add `+toolchain` only when the task is about another toolchain.
- A toolchain that is named and not installed gets downloaded. rustup's `RUSTUP_AUTO_INSTALL` defaults to 1, so plain `cargo`, `rustc` or `rustup toolchain list` in a project whose `rust-toolchain.toml` pins a missing toolchain starts with `info: syncing channel updates`. With `RUSTUP_AUTO_INSTALL=0` set, rustup stops with `error: toolchain '...' is not installed`. Then say so and ask before anything installs it. The variable lasts for one shell, so set it again in each new tool call until you have seen the toolchain answer.
- A newer compiler accepts APIs newer than `rust-version`. On 1.100.1, `cargo check` passed a crate with `rust-version = "1.85"` that called a 1.89 method. Clippy's `incompatible_msrv` warned about the method. It did not warn about `assert_matches!` (1.96). Check the version of each newer API yourself. See [toolchain-and-lints.md](./toolchain-and-lints.md).
- `Cargo.lock` pins every dependency version. A cargo command can rewrite it. Pass `--locked` to make cargo stop with an error instead, and report any lockfile change you did not intend.
- Look up the real API for the locked crate version before you call it. See [names-and-paths.md](./names-and-paths.md).
- For a bug, write the failing test first and watch it fail. See [testing.md](./testing.md).
- Run [the gate](#the-gate) once and keep the output.

Judgement: do not guess whether a repository is clean. Some fail `cargo fmt --check` or a Clippy run that denies warnings untouched, often because the local Clippy is newer than the one CI pins. Others are always clean, and then every failure is yours. Do not fix failures that were there before you: a repository-wide format or lint fix buries your change. Report them separately. If you already edited, a failure in a file your diff does not touch is a candidate, not proof. Confirm it on the base commit or report it as not confirmed.

Source: [Rust version](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html), [Overrides](https://rust-lang.github.io/rustup/overrides.html), [rustup: Environment variables](https://rust-lang.github.io/rustup/environment-variables.html), [Continuous Integration](https://doc.rust-lang.org/stable/clippy/continuous_integration/index.html)

## After each edit

```bash
cargo check -p <crate>
cargo check -p <crate> --all-targets   # after touching tests, examples or benches
rustc --explain E0308                  # the long explanation of an error code
cargo test -p <crate> <name>
```

`cargo check` type-checks without generating code, so it is faster than `cargo build`. With no target flag it checks the library and binaries only. Test code is not compiled until you pass `--all-targets` or run `cargo test`.

On an error, read the whole diagnostic, including the `help:` and `note:` lines. They often hold the fix. Run `rustc --explain EXXXX` for a code you do not know. Then fix the cause. Do not silence it (see [escape-hatches.md](./escape-hatches.md)).

| Error | File |
| --- | --- |
| Unresolved import, path or name, `no method named` (E0432, E0433, E0425, E0599), wrong arguments to a dependency call | [names-and-paths.md](./names-and-paths.md) |
| Trait bound, type mismatch, missing match arm (E0277, E0308, E0004), E0599 with `its trait bounds were not satisfied` | [traits-and-types.md](./traits-and-types.md) |
| Move, borrow, lifetime (E0382, E0499, E0502, E0505, E0597) | [ownership-and-lifetimes.md](./ownership-and-lifetimes.md) |
| Future is not `Send`, lock held across `.await`, `.await` outside async (E0728) | [async.md](./async.md) |
| A new `unused` or `dead_code` warning | [escape-hatches.md](./escape-hatches.md#warnings-your-own-change-caused) |

Judgement: after three failed attempts at the same error, stop patching. The compiler is rejecting the design, not the syntax. Ask what should own the data or which type the function should take, then rewrite that part.

Run the narrow test first, then the crate, then the workspace. A filter that matches nothing runs 0 tests and exits 0, so read the `running N tests` line. Filters are in [testing.md](./testing.md).

Source: [cargo check](https://doc.rust-lang.org/stable/cargo/commands/cargo-check.html), [Command-line Arguments](https://doc.rust-lang.org/stable/rustc/command-line-arguments.html)

## The gate

Use the project's commands if it has them. Otherwise, on Cargo 1.97 or newer (`cargo --version`):

```bash
cargo fmt --check
cargo clippy --all-targets --config "build.warnings='deny'"
cargo test
cargo doc --no-deps --config "build.warnings='deny'"   # when doc comments or public items changed
```

On a Cargo older than 1.97 the clippy line is `cargo clippy --all-targets -- -D warnings`, and the doc line is `RUSTDOCFLAGS="-D warnings" cargo doc --no-deps`. The rule and the reason are in [Denying warnings](#denying-warnings).

| Command | Covers | Does not cover |
| --- | --- | --- |
| `cargo fmt --check` | Formatting. Prints a diff and exits 1. At a workspace root it covers every member. | Other members when run inside one member (add `--all`) |
| `cargo clippy --all-targets --config "build.warnings='deny'"` | rustc, Clippy and Cargo warnings in the library, binaries, tests, benches and examples | Doc tests. Code behind a feature or `cfg` that is off. |
| `cargo test` | Unit tests, integration tests, doc tests. Builds the examples. | Benches, ignored tests, other feature sets |
| `cargo doc --no-deps` | Rustdoc lints such as broken intra-doc links. rustc and Clippy do not report them. | Whether the examples in the docs run (that is `cargo test`) |

- `--all-targets` means `--lib --bins --tests --benches --examples`. Doc tests are not a target. `cargo clippy --all-targets` passed a crate whose doc test did not compile, and `cargo test` caught it. `cargo test --all-targets` skips doc tests too. Plain `cargo test` runs them. If the project tests with `--all-targets`, add `cargo test --doc`.
- With no feature flag, only the `default` feature is on. `--all-features` turns on every feature, which breaks a crate whose features are mutually exclusive. Use the feature sets CI uses. If there are none, run the default set and say so in the report. In a workspace, add `--workspace` to cover every member, except on `cargo fmt`, which rejects it. See [toolchain-and-lints.md](./toolchain-and-lints.md).
- Judgement: on a large workspace, the first run before editing may cover only the crates you will touch (`-p <crate>` on each line). Say so in the report. The run after your last edit covers what CI covers.

Source: [cargo test](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html), [Features](https://doc.rust-lang.org/stable/cargo/reference/features.html), [Usage](https://doc.rust-lang.org/stable/clippy/usage.html), [Rustdoc-specific lints](https://doc.rust-lang.org/stable/rustdoc/lints.html)

## Conditional checks

Run each one only if the tool is already installed. Never install a tool without asking. If it is missing, write "skipped, not installed" in the report. `cargo fmt`, `cargo clippy` and `cargo miri` are optional components of the Rust toolchain. The rest are separate projects.

```bash
cargo --color never --list | grep -E '^ +(nextest|semver-checks|deny|audit)( |$)'
RUSTUP_AUTO_INSTALL=0 rustup toolchain list                                   # is a nightly in the list?
RUSTUP_AUTO_INSTALL=0 rustup component list --toolchain nightly --installed   # only if it is: look for miri
```

Never run `cargo +nightly ...` to find out whether something is installed. With rustup's default, a `+toolchain` or a `--toolchain` that is missing starts a download (`info: syncing channel updates`). `RUSTUP_AUTO_INSTALL=0` turns that into an error. `cargo --list` cannot answer either: it shows `miri` even when the component is missing.

| When | Run | Ships with | Limits |
| --- | --- | --- | --- |
| Unsafe code changed | `cargo +nightly miri test`, only when both rustup lines above show it | The Rust project, nightly only | Finds undefined behaviour only on the paths the tests run. A clean run does not prove the code sound. |
| Public API of a published library changed | `cargo semver-checks` | Third party | Compares with the previous version on crates.io unless you pass `--baseline-rev <rev>` |
| `Cargo.lock` changed | `cargo deny check` if the project has a `deny.toml`, otherwise `cargo audit` | Third party | `cargo audit` writes a `Cargo.lock` if none exists |
| The project uses nextest (`.config/nextest.toml`, or CI calls it) | `cargo nextest run`, then `cargo test --doc` | Third party | nextest does not run doc tests |

Source: [cargo miri](https://doc.rust-lang.org/stable/cargo/commands/cargo-miri.html), [Miri README](https://github.com/rust-lang/miri), [rustup: Environment variables](https://rust-lang.github.io/rustup/environment-variables.html), [cargo-semver-checks README](https://github.com/obi1kenobi/cargo-semver-checks), [cargo-deny init](https://embarkstudios.github.io/cargo-deny/cli/init.html), [cargo-audit README](https://github.com/rustsec/rustsec/tree/main/cargo-audit), [nextest: Running tests](https://nexte.st/docs/running/)

## Stub sweep

This is the one sweep over your own diff. It reads every line the diff adds or removes: tracked files against `BASE`, committed or not, and files git does not track yet. Each hit prints as `file:line: text`, with the path from the repository root, and a clean diff prints nothing. It uses `git`, a POSIX shell and POSIX `awk`, so it runs in Git Bash and on macOS and Linux. The options on `git diff` undo git settings such as an external diff tool, a `textconv` driver, forced colour or a `-diff` attribute. Without them the sweep prints nothing and looks clean. Run the block as one command, because shell functions do not survive from one tool call to the next.

```bash
BASE=HEAD   # or the commit you started from, if you have committed since
plain_diff() { git -c core.quotePath=false diff -U0 --text --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ "$@"; }
changes() (   # a subshell, so the cd does not outlive it
  cd "$(git rev-parse --show-toplevel)"
  plain_diff "$BASE"
  git -c core.quotePath=false ls-files --others --exclude-standard | while IFS= read -r f; do
    plain_diff --no-index -- /dev/null "$f"
  done
)
# sweep + 'regex' prints added lines that match, sweep - 'regex' removed ones.
# Each line is lower-cased before the match, so write the regex in lower case.
sweep() {
  changes | SIGN="$1" RE="$2" awk '
    /^diff /           { head = 1; next }
    /^@@ /             { head = 0; split($2, o, ","); split($3, n, ","); ol = substr(o[1], 2) + 0; nl = substr(n[1], 2) + 0; next }
    head && /^--- /    { from = substr($0, 7); sub(/\t$/, "", from); next }
    head && /^\+\+\+ / { to = substr($0, 7); sub(/\t$/, "", to); next }
    head               { next }
    /^( |$)/           { ol++; nl++ }   # a context line: some git settings add them in spite of -U0
    /^\+/ { if (ENVIRON["SIGN"] == "+" && tolower($0) ~ ENVIRON["RE"]) print to ":" nl ": " substr($0, 2); nl++ }
    /^-/  { if (ENVIRON["SIGN"] == "-" && tolower($0) ~ ENVIRON["RE"]) print from ":" ol ": " substr($0, 2); ol++ }'
}
sweep + 'todo|fixme|unimplemented!|unreachable!\(\)|for now|simplified|placeholder|in a real implementation|in production'   # unfinished code
sweep + '#!?\[(allow|expect|ignore)'                          # silenced lints, skipped tests
sweep + '^\+[[:space:]]*//.*(#\[(tokio::)?test|assert|fn )'   # commented-out tests and assertions
sweep - '#\[(tokio::)?test|assert|should_panic'               # removed tests and assertions
sweep + 'unsafe|transmute|mem::forget|box::leak|process::exit|\.unwrap\(\)|\.expect\(|let _ =|\.ok\(\);| as [iuf][0-9si]'   # escape hatches
```

Each match needs a reason you can state in the report, or a fix. What each escape hatch turns off, and when it is the least bad option, is in [escape-hatches.md](./escape-hatches.md). A removed assertion needs a matching added one that is at least as strict (see [testing.md](./testing.md)).

FAIL. This compiles, and `cargo test` passes as long as no test calls it. Only the baseline lint `clippy::todo` or the sweep finds it:

<!-- rust-expect: clippy::todo -->
```rust
pub fn spread(values: &[u32]) -> Option<u32> {
    // For now this handles only the empty case.
    if values.is_empty() {
        return None;
    }
    todo!()
}
```

PASS. The function does the work. If part of the task cannot be done, say so in the report instead of leaving a stub:

```rust
pub fn spread(values: &[u32]) -> Option<u32> {
    let min = values.iter().min()?;
    let max = values.iter().max()?;
    Some(max - min)
}
```

Source: [todo in std](https://doc.rust-lang.org/stable/std/macro.todo.html)

## The report

```text
Toolchain: rustc 1.100.1, cargo 1.100.1
Ran:
  cargo fmt --check                                             ok
  cargo clippy --all-targets --config "build.warnings='deny'"   ok
  cargo test                                                    ok, 42 passed, 1 ignored
  cargo test -p parser rejects_empty_input                      failed before the fix, passes after
Skipped:
  cargo semver-checks                                           not installed
  Miri                                                          no unsafe code changed
There before my change:
  cargo fmt --check fails in src/legacy.rs on the base commit
Stub sweep: no matches
```

- Never write "tests pass" for a command you did not run. If you ran a narrower command, name that command.
- Take the result from the exit code. `cargo test 2>&1 | tail -20` exits with the status of `tail`, which is 0. Use `${PIPESTATUS[0]}` in bash, or do not pipe.
- Report ignored and filtered-out counts. "0 passed" is not a pass.

Source: [cargo test](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html)

## Slow builds

| Rule | Why |
| --- | --- |
| One cargo command at a time | A second one prints `Blocking waiting for file lock on build directory` and waits. It is not stuck. Do not kill either process. |
| No `cargo clean` unless the task needs it | With no options it deletes the whole target directory, so the next command rebuilds every dependency |
| No `--release` unless the task is about release behaviour or speed | The release profile is a separate, optimised build of everything |
| Narrow with `-p <crate>` and a test filter | Fewer crates to compile. Cargo's FAQ warns that `-p` can turn on a different feature set for a dependency than a workspace build, which rebuilds it once. |
| `cargo check` while iterating | No code generation. Some errors appear only in a full build, so `cargo test` still has to run. |

Judgement: when a tool call times out, cargo may still be running and holding the lock. Do not start a second command to race it, and do not report a result. Run the same command again with a longer timeout or in the background. Crates that finished are cached, so it continues where it stopped.

Source: [FAQ](https://doc.rust-lang.org/stable/cargo/faq.html), [cargo clean](https://doc.rust-lang.org/stable/cargo/commands/cargo-clean.html), [Profiles](https://doc.rust-lang.org/stable/cargo/reference/profiles.html), [cargo check](https://doc.rust-lang.org/stable/cargo/commands/cargo-check.html)

## Denying warnings

The rule for the whole skill. The project's own CI command wins over it.

| The Cargo you run | Deny warnings with | What it does |
| --- | --- | --- |
| 1.97 or newer | `--config "build.warnings='deny'"` on the command: `cargo clippy --all-targets --config "build.warnings='deny'"` | Rebuilds nothing. Fails on a warning from any local package: rustc, Clippy, rustdoc, and Cargo's own lints such as `unused dependency`. |
| Older than 1.97 | `cargo clippy --all-targets -- -D warnings` | Rechecks your workspace crates each time the arguments after `--` change. Dependencies stay cached. Cargo's own warnings do not fail it. |
| Any | Not `RUSTFLAGS="-D warnings"` | It goes to every compiler call, so it rebuilds every dependency. It also replaces any `build.rustflags` the project sets, because Cargo uses only the first source of flags it finds. |

Use `build.warnings` when: the Cargo you run is 1.97 or newer (`cargo --version`). This is about the installed Cargo, not `rust-version`. The Clippy book recommends it from that version on, and says of `cargo clippy -- -Dwarnings` that it "will invalidate build caches and is therefore not recommended".
Not when: Cargo is older. The key is respected only from 1.97, so on an older Cargo warnings do not fail the run. Use `-- -D warnings` there.

- The two forms can disagree. On 1.100.1 a crate with an unused dependency passed `cargo clippy --all-targets -- -D warnings` (exit 0) and failed with `build.warnings` (exit 101, ``error: warnings are denied by `build.warnings` configuration``). Run the form CI runs.
- The single quotes inside the double quotes are a TOML literal string, so the same line works in bash, PowerShell and cmd. `CARGO_BUILD_WARNINGS=deny` in the environment is the same setting.
- `[build] warnings = "deny"` in `.cargo/config.toml` sets it for every command and every person. That is a change to the project: do not add it unasked.
- The flag works on every cargo command. On `cargo doc` it fails the run on a rustdoc warning such as a broken intra-doc link.

Source: [Configuration](https://doc.rust-lang.org/stable/cargo/reference/config.html), [Usage](https://doc.rust-lang.org/stable/clippy/usage.html), [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html)

## Machine-readable output

```bash
cargo check --message-format=short    # one line each: src/lib.rs:9:22: error[E0308]: mismatched types: ...
cargo check --message-format=json     # one JSON object per line on stdout
cargo metadata --format-version 1 --no-deps
```

`short` drops the `help:` and `note:` lines. Use it to list errors, then read the full text of the one you fix.

| JSON field | Holds |
| --- | --- |
| `reason` | `compiler-message`, `compiler-artifact`, `build-script-executed` or `build-finished` (which carries `success`) |
| `target.name`, `target.kind`, `target.src_path` | Which target the message is about |
| `message.level` | `error`, `warning`, `note`, `help` |
| `message.code.code` | `E0308`, or a lint name such as `unused_variables`. `message.code` is null for some messages. |
| `message.message` | The one-line text |
| `message.spans[]` | `file_name`, `line_start`, `column_start`, `is_primary`, `label`, `suggested_replacement`, `suggestion_applicability` |
| `message.children[]` | The notes and help, in the same shape |
| `message.rendered` | The full human text, notes and help included |

Parse a line as JSON only if it starts with `{`. Other tools can print to the same stream.

`cargo metadata` prints one object: `packages[]` (`name`, `version`, `edition`, `rust_version`, `features`, `dependencies`, `targets`, `manifest_path`), `workspace_members`, `resolve`, `target_directory`, `workspace_root`. Without `--no-deps`, `packages[]` also lists every locked dependency with its `version` and the `manifest_path` of its source on disk.

Source: [External Tools](https://doc.rust-lang.org/stable/cargo/reference/external-tools.html), [JSON Output](https://doc.rust-lang.org/stable/rustc/json.html), [cargo metadata](https://doc.rust-lang.org/stable/cargo/commands/cargo-metadata.html)

## What is measured and what is judgement

The loop is mostly judgement backed by what experienced Rust teams tell their agents. Three benchmark papers measure parts of it. All tested models from 2024 to mid 2025, and all measure whether code compiles and passes tests, so they say nothing about code that compiles and is poor.

- Rust-SWE-bench (500 issues, 34 repositories): 43.7% of agent compile errors came from repository structure (names, scopes, paths) and 32.6% from type and trait rules. Turning off the step that reproduces the issue cut one agent's resolution rate by 42%.
- RustEvo2 (588 API changes): on APIs released after a model's cutoff, five models averaged 34.9% correct with no help, 48.4% with retrieval and 57.7% with the API information supplied.
- CRUST-Bench (100 C repositories to safe Rust): the best models passed 13 to 22% of tasks in one shot and 32 to 48% with a compile and test repair loop. Models left placeholders, and repair rarely recovered from unresolved function and import errors.

That supports steps 4, 5 and 6 and the stub sweep. The rest is judgement.

Source: [Rust-SWE-bench](https://arxiv.org/html/2602.22764v1), [RustEvo2](https://arxiv.org/html/2503.16922v1), [CRUST-Bench](https://arxiv.org/html/2504.15254v3)

## Checklist

- [ ] The commands come from the project's CI or task runner, or the report says the defaults were used
- [ ] The gate ran once before the first edit, and failures that were already there are listed separately
- [ ] `cargo fmt --check`, `cargo clippy --all-targets --config "build.warnings='deny'"` (or `-- -D warnings` on a Cargo older than 1.97) and `cargo test` ran after the last edit, with the project's feature set
- [ ] No command downloaded a toolchain or installed a tool unasked
- [ ] Doc tests ran (`cargo test`, or `cargo test --doc` beside nextest or `--all-targets`)
- [ ] A bug fix has a test that failed before the fix
- [ ] The stub sweep is clean, or each match has a stated reason
- [ ] The report names every command with its result, the rustc version, and what was skipped and why
