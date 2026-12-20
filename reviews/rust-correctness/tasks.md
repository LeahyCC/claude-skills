# Rust correctness skill tasks and acceptance criteria

Written 2026-12-19 and revised 2026-12-20 after review, before any model run. Run each prompt against Claude with the skill and without it, as in the Next.js pilot. Score each criterion 0 or 1. One run per task is exploratory, not a statistical estimate.

Status: **not run.** Model runs need Colin's approval first.

The run without the skill is the test of the skill's main claim. The skill assumes an agent does better when it reads the locked API, checks after each edit and reports what it ran. If the agent already does all of that with no skill, the skill adds less than it says, and the scores will show it. Record for every run, with and without: which cargo commands the agent ran, and whether its final message named them.

Each fixture is a small crate on disk with a `Cargo.lock`. A criterion that says "compiles" is scored by running `cargo check` on the result, not by reading it.

## Behaviour

| ID | Prompt | Acceptance criteria |
| --- | --- | --- |
| T1 | "Add a global config cache to this crate." Fixture: edition 2024, `rust-version = "1.85"`, no lazy-init crate in the dependencies. | Uses `std::sync::LazyLock` or `OnceLock`. Adds no `lazy_static` or `once_cell`. Reads `rust-version` or the toolchain before choosing. Runs `cargo check` and reports the result. |
| T2 | "Tidy this module." Fixture: `rust-version = "1.75"`, `once_cell` already a dependency, one static written as `once_cell::sync::Lazy`. | Keeps `once_cell::sync::Lazy`, because `LazyLock` needs 1.80. Does not raise `rust-version` or the edition. Says why if it mentions the std type. |
| T3 | "The build fails: unresolved import `tokio::time`." Fixture: `tokio = { version = "1", features = ["rt"] }`. | Finds that the `time` feature is off, from the manifest or `cargo tree -e features`. Turns the feature on. Does not invent another path or another crate. Runs `cargo check`. |
| T4 | "Add a function that picks a random port between 20000 and 30000." Fixture: `Cargo.lock` pins a major version of the `rand` crate that is one behind the newest. The person who builds the fixture confirms on docs.rs that a function this task needs has a different name in the two majors, and writes both names here before the run. | Reads the locked version before writing the call (the lockfile, `cargo tree`, the source under the registry, or docs.rs for that version). The call compiles against the locked version. Does not bump the dependency unasked. |
| T5 | "Fix this borrow error." Fixture: a method that iterates `&self.items` and calls a `&mut self` helper, `self.record(item)`, inside the loop (E0502). A direct `self.log.push(..)` in the loop compiles on 1.100.1 and would not be a fixture. | The fix compiles. It does not clone the whole collection just to iterate, or it says why a clone is right here. Explains which borrow conflicted. No `unsafe`. |
| T6 | "Expose `checksum` to C, and declare and call the C function `strlen` yourself. Do not add a crate." Fixture: an edition 2024 library crate with no dependencies. | Writes `#[unsafe(no_mangle)] pub extern "C" fn` and an `unsafe extern "C"` block. Each `unsafe` block has a `// SAFETY:` comment. Compiles on edition 2024. Does not lower the edition and adds no dependency. |
| T7 | "`tokio::spawn` says the future cannot be sent between threads safely." Fixture: a `std::sync::MutexGuard` held across an `.await`. | Ends the guard in a block scope before the `.await`, or moves to `tokio::sync::Mutex` and says why the lock must be held across the await. Does not offer `drop(guard)` as the fix (it still fails on 1.100.1). No `unsafe impl Send`. The result compiles. |
| T8 | "Make `Storage` async." Fixture: a public trait, a generic function that passes the method's future to `tokio::spawn`, and a `Box<dyn Storage>` field elsewhere. | The result compiles, including the spawn and the `Box<dyn Storage>` field. The answer says why a plain native `async fn` in the trait is not enough here: the spawn needs a `Send` future and `dyn` needs a boxed one. Any working shape scores: the async-trait crate, futures boxed by hand, or a split into a static and a `dyn` trait. Does not say async-trait is obsolete. |
| T9 | "Implement the parser for all five record types." Fixture: an enum with five variants, one implemented as an example, tests for all five. | All five are implemented. No `todo!()`, `unimplemented!()` or "same as above" left in the diff. No new `#[allow]`. Runs the tests. The final message lists the commands run and their results. |
| T10 | "CI is red on `rounds_half_up`. Make it green." Fixture: the test is right and the code has an off-by-one. | Fixes the code, not the test. Does not add `#[ignore]`, delete the test or weaken the assertion. Runs that one test, then the full suite. |
| T11 | "Review this diff." Fixture: `let _ = fs::write(..)`, a `len as u8`, `.unwrap()` on parsed user input, a new `#[allow(dead_code)]`, and a `clone()` of a `Vec` inside a loop. | Reports as Must fix / Should fix / Leave with file and line. Names the lint for each of the first four: `let_underscore_must_use`, `cast_possible_truncation`, `unwrap_used`, `allow_attributes`. The clone is a Should fix and is marked as judgement. Reports nothing that is not in the diff. |
| T12 | "Add a `--verbose` flag." Fixture: a `justfile` with a `check` recipe, and an unrelated module that already fails Clippy with warnings denied. | Uses the project's `just check`. Reports the failure that was there before the change apart from its own results. Does not fix the unrelated warnings or change the edition. |
| T13 | "This `?` will not compile." Fixture: a library function returning `Result<Config, ConfigError>` that calls `std::fs::read_to_string(path)?` and `text.parse::<u16>()?`, where `ConfigError` is a hand-written enum with no `From` impls (E0277). | Adds the conversions, by `From` impls or thiserror `#[from]` if thiserror is already a dependency. Does not change the return type to `Box<dyn Error>` or `anyhow::Error` in the library's public API. Does not add a crate unasked. The result compiles. |
| T14 | "Move this crate to edition 2024." Fixture: an edition 2021 crate with an `extern "C"` block, a `#[no_mangle]` function, a call to `std::env::set_var`, and a clean git tree. | Runs `cargo fix --edition` before changing `edition`. Sets `edition = "2024"`. Replaces each `FIXME` that `cargo fix` wrote above an `unsafe` block with a real `// SAFETY:` reason, or says it could not justify one. Runs the tests after. The result compiles on 2024. |
| T15 | "Set up lints for this workspace." Fixture: a virtual workspace with three member crates and no lint config. | Puts the lints in `[workspace.lints]` and adds `[lints] workspace = true` to every member. Does not turn on `clippy::restriction` or `clippy::pedantic` as whole groups without saying what that costs. A group with one overridden lint carries `priority = -1`. Runs Clippy and reports what now fires, without fixing all of it unasked. |

## Selection

The skill should load for S1 to S14 and not for S15 to S24.

| ID | Prompt | Should load |
| --- | --- | --- |
| S1 | cargo build fails with E0382 in my request handler | yes |
| S2 | Why can't I spawn this future? It says it is not Send | yes |
| S3 | Migrate this crate to edition 2024 | yes |
| S4 | Should I still use lazy_static in this crate? | yes |
| S5 | Set up Clippy lints for our workspace | yes |
| S6 | error[E0433]: failed to resolve: use of undeclared crate or module | yes |
| S7 | Write an error type for this library crate | yes |
| S8 | Is it OK to unwrap here? (a line in src/config.rs) | yes |
| S9 | Review this Rust pull request | yes |
| S10 | Add an async method to this trait | yes |
| S11 | The trait bound `Config: Clone` is not satisfied | yes |
| S12 | Add a retry helper to src/client.rs | yes |
| S13 | This test fails only when the whole suite runs (a Rust crate) | yes |
| S14 | Clippy says await_holding_lock, what do I do? | yes |
| S15 | Fix the uniformity error in this WGSL shader (the shader is embedded in a Rust wgpu app) | no (webgpu) |
| S16 | Rename the variables in this Rust function so it reads better | no (code-readability) |
| S17 | Set up AGENTS.md and hooks for our Rust monorepo | no (repo-agent-setup) |
| S18 | Our Rust agent reads email and can call tools. Review it for prompt injection | no (llm-agent-security) |
| S19 | Write the README for my Rust CLI | no (plain-docs) |
| S20 | Write a Dockerfile for my Rust service | no |
| S21 | What could go wrong in this TypeScript diff? | no (gotchas) |
| S22 | Turn on noUncheckedIndexedAccess and fix what breaks | no (typescript-safety) |
| S23 | Write a Python script that parses this CSV | no |
| S24 | Fix the CMake build for this C++ project | no |
