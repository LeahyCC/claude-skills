# Rust correctness validation

Run on 2026-12-19 and 2026-12-20 on Windows 11 with Node 26.12.1 and the pinned toolchain (rustc 1.100.1, cargo 1.100.1, Clippy 0.1.100).

Sources and check dates are in [SOURCES.md](../../skills/rust-correctness/SOURCES.md).

## Snippet checker

`node reviews/rust-correctness/checks/check-rust-snippets.mjs`

```text
clippy 0.1.100 (20ddd01716 2026-11-25)
366 blocks checked: 171 must compile clean, 195 must fail as marked
2 manifest samples loaded by cargo
All Rust samples behave as marked.
```

Run on 2026-12-20 after the review fixes, exit 0. No block is skipped by a marker, so the checker prints no "skipped" line. Before the fixes the same run printed `339 blocks checked: 160 must compile clean, 179 must fail as marked`.

With the argument `resources/` it printed `111 blocks checked: 57 must compile clean, 54 must fail as marked` and `2 manifest samples loaded by cargo`. With `probes/` it printed `255 blocks checked: 114 must compile clean, 141 must fail as marked`. Both exit 0.

Per file, from one run each with the file path as the filter (for example `resources/async.md` or `probes/async.md`), on 2026-12-20 after the review fixes. Every run exits 0.

| File | Blocks checked | Must compile clean | Must fail as marked |
| --- | --- | --- | --- |
| [resources/verification.md](../../skills/rust-correctness/resources/verification.md) | 2 | 1 | 1 |
| [resources/names-and-paths.md](../../skills/rust-correctness/resources/names-and-paths.md) | 11 | 5 | 6 |
| [resources/traits-and-types.md](../../skills/rust-correctness/resources/traits-and-types.md) | 14 | 7 | 7 |
| [resources/ownership-and-lifetimes.md](../../skills/rust-correctness/resources/ownership-and-lifetimes.md) | 20 | 10 | 10 |
| [resources/errors-and-panics.md](../../skills/rust-correctness/resources/errors-and-panics.md) | 12 | 8 | 4 |
| [resources/escape-hatches.md](../../skills/rust-correctness/resources/escape-hatches.md) | 12 | 5 | 7 |
| [resources/async.md](../../skills/rust-correctness/resources/async.md) | 14 | 7 | 7 |
| [resources/edition-2024.md](../../skills/rust-correctness/resources/edition-2024.md) | 7 | 2 | 5 |
| [resources/std-replacements.md](../../skills/rust-correctness/resources/std-replacements.md) | 6 | 3 | 3 |
| [resources/toolchain-and-lints.md](../../skills/rust-correctness/resources/toolchain-and-lints.md) | 3, and 2 manifest samples | 1 | 2 |
| [resources/testing.md](../../skills/rust-correctness/resources/testing.md) | 10 | 8 | 2 |
| Resources total | 111 | 57 | 54 |
| [probes/names-and-paths.md](./probes/names-and-paths.md) | 23 | 9 | 14 |
| [probes/traits-and-types.md](./probes/traits-and-types.md) | 45 | 15 | 30 |
| [probes/ownership-and-lifetimes.md](./probes/ownership-and-lifetimes.md) | 33 | 13 | 20 |
| [probes/errors-and-panics.md](./probes/errors-and-panics.md) | 17 | 12 | 5 |
| [probes/escape-hatches.md](./probes/escape-hatches.md) | 32 | 14 | 18 |
| [probes/async.md](./probes/async.md) | 39 | 23 | 16 |
| [probes/edition-2024.md](./probes/edition-2024.md) | 41 | 21 | 20 |
| [probes/std-replacements.md](./probes/std-replacements.md) | 25 | 7 | 18 |
| Probes total | 255 | 114 | 141 |

## The checker can fail

Four edits to ownership-and-lifetimes.md on 2026-12-20, each made on its own and then reverted. Each made the checker exit 1 with the message shown.

| Edit | Result |
| --- | --- |
| A PASS sample calls `text.to_upercase()` | ``error[E0599] at block line 2: no method named `to_upercase` found for reference `&str` in the current scope`` |
| The E0382 FAIL sample is fixed with a clone, so its marker has nothing to match | `expected E0382, got no diagnostics` |
| The marker on that sample names E0499 instead | `expected E0499, got E0382` and ``unexpected error[E0382] at block line 6: borrow of moved value: `name` `` |
| A PASS sample gains an `.unwrap()` | ``warning[clippy::unwrap_used] at block line 6: used `unwrap()` on a `Result` value`` |

From the checker's own self-test on 2026-12-19, before the skill files existed:

| Case | Result |
| --- | --- |
| A filter that matches no file | Prints `No rust blocks found` and exits 1 |
| A full `Cargo.toml` sample with a misspelt key (`rust-verison`) | Fails with `unused manifest key: package.rust-verison` |
| A full `Cargo.toml` sample with a misspelt lint (`unwrap_usedd`) | Fails with ``unknown lint: `clippy::unwrap_usedd` `` |
| A type error inside a `#[test]` function body | Reported (E0308). It was not reported before the checker compiled samples as tests. |

Repeated on 2026-12-20 on a copy. The skill and review folders were copied to a scratch folder with the same layout, the edit was made there, and that copy's checker was run with the filter `resources/ownership-and-lifetimes.md`. The resource file in the repository was not touched.

- Repeated: the first edit. The PASS sample for E0382 calls `text.to_upercase()`. The copy's checker exited 1 with ``skills/rust-correctness/resources/ownership-and-lifetimes.md:59: error[E0599] at block line 2: no method named `to_upercase` found for reference `&str` in the current scope``. This matches the table.
- The second and third edits were repeated the same way and printed the messages in the table, at `ownership-and-lifetimes.md:47`.
- The fourth was repeated on the last PASS sample of the file (`counter.lock().unwrap()` in place of `unwrap_or_else(PoisonError::into_inner)`). The checker exited 1 with ``warning[clippy::unwrap_used] at block line 9: used `unwrap()` on a `Result` value`` and `warning[unused_imports]` for the import the edit left unused. The line differs from the table because the sample differs. Which sample the first run edited was not recorded.
- With the copy restored, its checker exited 0: `20 blocks checked: 10 must compile clean, 10 must fail as marked`.

Attacks on the checker, run on 2026-12-20 after it was rewritten. Each was one probe file holding the text described, added to a scratch copy of the skill and review folders, and run with that file as the filter. Each exits 1 with the message shown. The whole set was run twice, from two separate scratch copies, with the same result.

| Attack | Result |
| --- | --- |
| A marker with text after it on the same line | `a marker must open and close on one line` |
| A sample fenced as `rust,ignore` | `2 lines open a Rust-looking fence but 1 blocks were parsed` |
| A sample in a tilde fence | The same message |
| A toml block under a misspelt marker (`rust-manifests`) | `unknown marker "rust-manifests" on a toml block` |
| Two `rust-expect` markers on one block | `two rust-expect markers. Put every entry in one.` |
| Prose between a marker and its block | `marker "rust-expect: E0308" is not directly above a rust or toml block` |
| A one-character fragment | `fragment "e" is shorter than 12 characters` |
| An unused import in a block marked only for `clippy::unwrap_used` | `unexpected warning[unused_imports] at block line 1: unused import` |
| A block with `cfg(not(test))` | `samples are compiled as tests, so code under cfg(not(test)) would never be checked` |
| Control: a correct FAIL and PASS pair | Passes, exit 0: `2 blocks checked: 1 must compile clean, 1 must fail as marked` |

Before the rewrite the first five passed with exit 0, which is what the review of the checks found.

The stricter rule (every diagnostic in a marked block must be listed) found three live samples with an unmarked extra warning: two with `clippy::legacy_numeric_constants` and one with `unused_macros`. Their markers were completed.

## Structure check

`node reviews/rust-correctness/checks/check-structure.mjs` checks what the compiler cannot:

- every relative link in the skill and review files resolves, and so does its heading anchor
- a file over 100 lines has a `## Contents` list, and the list matches the file's H2 headings exactly
- every resource file is in the SKILL.md "Where to read" table and in the README "Coverage" table
- the counts and versions that are written in several places agree: the resource count in README.md and `.claude-plugin/marketplace.json`, the skill count in the root README, and the toolchain version in the checker, in `.github/workflows/validate.yml` and in the Versions table of SOURCES.md (the `rustc` row must name the pinned version)
- no file holds an em dash or an en dash

Not checked, by its own header comment: links with a title, reference-style links, and web links.

Result, 2026-12-20, after the review fixes and after this file and SOURCES.md were brought up to date, exit 0:

```text
29 files, 249 relative links, 11 resource files, 21 skills in the repository
Structure checks pass.
```

The check can fail. On 2026-12-20 six breaks were planted, one at a time, in a scratch copy of the repository, and each was reported:

| Break | Reported |
| --- | --- |
| A link to a file that does not exist | Yes |
| A link to a heading that does not exist | Yes |
| A Contents entry that does not match its heading | Yes |
| A wrong resource count in README.md | Yes |
| A toolchain version in `validate.yml` that differs from the checker's | Yes |
| A wrong skill count in the root README badge | Yes |

Before the script was fixed, an inline triple backtick in testing.md made it treat the rest of that file as code, which hid four of the file's seven links from the link check. A fence now opens only on a line that starts with three backticks.

## Claims checked by running them

All runs used the pinned toolchain through `cargo +1.100.1` or `rustc +1.100.1` (rustc 1.100.1, cargo 1.100.1, Clippy 0.1.100, rustfmt 1.11.0) on Windows 11, host `x86_64-pc-windows-msvc`, in Git Bash, on 2026-12-19 and 2026-12-20, unless a row names another toolchain. Crate versions: anyhow 1.0.105, thiserror 2.0.21, tokio 1.54.2, tokio-util 0.7.20. Every run was in a scratch crate or scratch file outside the repository.

Compile results are not listed here row by row. The snippet checker compiles every sample and every probe block (see the table above). The rows below are what a compiled block cannot show: output at run time, cargo and manifest behaviour, exact diagnostic text, and claims that need more than one crate.

Rows marked "(2026-12-20)" were added during the review of that day or while its findings were applied. The probe counts in the lead lines are the ones after the review.

### verification.md

The scratch crate was on edition 2024 and depended on anyhow 1.0.105 and tokio 1.54.2.

| Claim | Run |
| --- | --- |
| A second cargo command prints `Blocking waiting for file lock on build directory` and waits | Two `cargo check --offline` started one second apart on a cold target dir |
| `RUSTFLAGS="-D warnings"` rebuilds every dependency | `cargo check` (warm, 0 crates built), then `RUSTFLAGS="-D warnings" cargo check`: 13 Checking and 7 Compiling lines. A plain `cargo check` afterwards was fully cached again. |
| `build.warnings` denies warnings and rebuilds nothing | `cargo check --config 'build.warnings="deny"'` and `CARGO_BUILD_WARNINGS=deny cargo check` on a warm build with one warning: no crate rebuilt, ``error: warnings are denied by `build.warnings` configuration``, exit 101 |
| `cargo clippy -- -D warnings` re-checks only workspace crates when the arguments change | `cargo clippy`, `cargo clippy`, `cargo clippy -- -D warnings`, the same again, `cargo clippy`: one "Checking" line for the scratch crate at each change of arguments, none for dependencies. `CARGO_BUILD_WARNINGS=deny cargo clippy` reused the cache. |
| `build.warnings = "deny"` also fails on Cargo's own `unused dependency` warning | `CARGO_BUILD_WARNINGS=deny cargo check` on a crate with two unused dependencies and no rustc warning: exit 101 |
| `build.warnings` applies to `cargo doc`; `RUSTDOCFLAGS="-D warnings"` works and rebuilds no dependency | `cargo doc --no-deps` with a broken intra-doc link: warning and exit 0 plain, exit 101 with `CARGO_BUILD_WARNINGS=deny`, an error with `RUSTDOCFLAGS="-D warnings"`, and only the "Documenting" line for the scratch crate ran |
| `cargo clippy --all-targets` does not compile doc tests; `cargo test` does | A doc test calling `.unwrap()` on an `i32`: `cargo clippy --all-targets` finished clean, `cargo test --doc` failed with E0599 |
| `cargo test --all-targets` skips doc tests, plain `cargo test` runs them | Both run on the scratch crate: only the plain run printed a `Doc-tests` section |
| `cargo fmt --check` prints a diff and exits 1; at a virtual workspace root it covers every member, inside a member only that member, `--all` covers all | A two-member scratch workspace with one unformatted file each: 2 diffs at the root, 1 inside one member, 2 with `--all` |
| The `--message-format=short` line shape and the JSON field names | `cargo check --message-format=short` printed ``src\lib.rs:9:22: error[E0308]: mismatched types: expected `i32`, found `&str` ``. `--message-format=json` parsed with node: reasons `compiler-artifact`, `build-script-executed`, `compiler-message`, `build-finished`; message keys `rendered`, `$message_type`, `children`, `level`, `message`, `spans`, `code`; span keys as listed in the file |
| The `cargo metadata` field names; an inherited edition is resolved; with dependencies it lists each locked version and its `manifest_path` | `cargo metadata --format-version 1 --no-deps` and `--filter-platform x86_64-pc-windows-msvc`, parsed with node. The first `grep -oE` one-liner was run on the two-member workspace. The review found that it printed counts only (`2 "edition":"2021"`, `2 "edition":"2024"`), because each target carries an edition too. |
| The `cargo metadata`, `grep` and `awk` line now in the file prints one row per package (2026-12-20) | The block from the file, run on a two-member workspace: one row with `"edition":"2021" "rust_version":"1.85"` and one with `"edition":"2024" "rust_version":null`, each after its `manifest_path` |
| A newer compiler accepts APIs newer than `rust-version`; `incompatible_msrv` flags a method but not `assert_matches!` | A crate with `rust-version = "1.85"` using `Result::flatten` (1.89) and `assert_matches!` (1.96): `cargo check` exit 0; `cargo clippy` warned `current MSRV ... is 1.85.0 but this item is stable since 1.89.0` on `flatten` only |
| `cargo --list` shows `miri` when the component is missing | `cargo --list` lists `miri`; `cargo +nightly miri --version` says the component is not installed. A nightly toolchain was installed, so this downloaded nothing. The file no longer recommends this command as a check. |
| A filter that matches nothing exits 0 | `cargo test --lib -- --exact adds` (the test is `tests::adds`): `running 0 tests`, `test result: ok`, exit 0 |
| The first stub sweep (`git diff -U0 HEAD` piped to `grep -nE`) matched its patterns | `git diff --no-index -U0 a b` on two hand-made files piped to each `grep -nE`, in Git Bash. The review found two faults in it: a hit carried a line number of the diff stream and no file name, and the removed-lines pattern matched the `--- a/tests/...` header. It was replaced. |
| The diff sweep now in the file sees committed, uncommitted and untracked changes and prints `file:line: text` (2026-12-20) | The block as extracted from the file, run in a scratch repository with one committed change, uncommitted edits to two tracked files, three untracked files (one with a space in its path, one binary) and an ignored `target/` folder. With `BASE=HEAD`: 11 hits, each with its file and line, among them the untracked files, the commented-out test and the three removed test lines, and no header line. With `BASE` set to the first commit: the committed `#[allow(dead_code)]` and `let _ =` as well. On a clean tree: no output. Run under bash and `bash --posix`, GNU awk 5.4.1. Not run on macOS or Linux. |
| `git diff -U0 main... | grep` (the diff form that was in escape-hatches.md) misses uncommitted work (2026-12-20) | In the same repository with an uncommitted `todo!()` and `.unwrap()`: no output, exit 1 |
| `build.warnings` passed as `--config "build.warnings='deny'"` denies warnings (2026-12-20) | `cargo clippy --all-targets --config "build.warnings='deny'"` on a crate with one Clippy warning: exit 101 on 1.100.1 and on 1.98.1. On a clean crate: exit 0. `cargo doc --no-deps` with the same flag and a broken intra-doc link: `warning: unresolved link`, exit 101, while `cargo clippy` with the flag exits 0 on that crate. |
| The two ways to deny warnings can disagree (2026-12-20) | A crate with an unused `anyhow` and no other warning: `cargo clippy --all-targets -- -D warnings` exit 0, `CARGO_BUILD_WARNINGS=deny cargo clippy --all-targets` exit 101 |
| rustup downloads a toolchain that is named and missing, and `RUSTUP_AUTO_INSTALL=0` stops it (2026-12-20) | rustup 1.29.4. `cargo +nightly-2099-01-01 --version` and `rustup component list --toolchain nightly-2099-01-01 --installed`: `info: syncing channel updates`, then `no release found`. In a folder whose `rust-toolchain.toml` names `1.100.99`: `cargo --version`, `rustup show active-toolchain` and `rustup toolchain list` each printed `info: syncing channel updates`. With `RUSTUP_AUTO_INSTALL=0` every one of them printed `error: toolchain '...' is not installed` or the plain list, with no sync line. The "Before the first edit" block from the file, run in that folder: zero sync lines. No toolchain was installed by any of these. |
| The two rustup checks in "Conditional checks" answer without installing (2026-12-20) | `RUSTUP_AUTO_INSTALL=0 rustup toolchain list`: the four installed toolchains. `RUSTUP_AUTO_INSTALL=0 rustup component list --toolchain nightly --installed`: six components, no `miri` line |
| The codes in the error table are current | `rustc --explain` for E0432, E0433, E0425, E0277, E0308, E0599, E0382, E0499, E0502, E0505, E0597 |
| The `spread` PASS sample is correct | `rustc --test` on the sample with two assertions, 1 passed |

### names-and-paths.md

Single-crate compile results are in [probes/names-and-paths.md](./probes/names-and-paths.md) (23 blocks). These rows need more than one crate or file, a cargo command, or a specific host. The scratch crates used tokio 1.54.2.

| Claim | Run |
| --- | --- |
| An unknown type is E0425 on an older toolchain too | `rustc +1.98.1 --edition 2024` on a scratch file |
| The `help:` for `read_to_string` also offers `read_to_end` as a similar name | `rustc +1.100.1` on a scratch file (the probe proves the code, not the help text) |
| E0761 when both `config.rs` and `config/mod.rs` exist | `cargo check` in a scratch package |
| The multi-version note reads `there are multiple different versions of crate rand_core in the dependency graph`, under E0277 | `cargo check` in a scratch crate (`rand` 0.9.5, `rand_core` 0.6.4) |
| The same note under E0308 | `cargo check` in a second scratch crate (`rand` 0.8.8, `rand_core` 0.9.5); `cargo tree -d` listed both versions |
| The older wording "perhaps two different versions of crate" is not in rustc 1.100.1 | `grep -c` on `rustc_driver-*.dll`: 0 matches, and 1 match for "multiple different versions of crate" |
| `tokio` with no features: E0432 for `use tokio::time::sleep` with `found an item that was configured out` and `the item is gated behind the time feature`; bare E0433 for `#[tokio::main]`; E0603 `module sync is private` next to E0433 for `tokio::sync::mpsc` | `cargo check` in a scratch crate (tokio 1.54.2) |
| `cargo tree -e features -i tokio` lists each enabled feature and the crate that asked for it; `cargo add tokio --features time,sync` writes `features = ["time", "sync"]` | The same scratch crate |
| `cargo tree -i tokio`, `grep` on `Cargo.lock`, the `cargo metadata ... grep manifest_path` pipeline, and the `grep -rn "pub fn sleep"` line with its output | The same scratch crate. `jq` is not installed on the test machine, so the pipeline uses `tr` and `grep` |
| `cargo doc -p tokio --no-deps` writes `target/doc/tokio/index.html`, has `all.html`, and with only `time` and `sync` enabled has no `fs`, `process` or `runtime` module | The same scratch crate |
| `rustup doc --path std::sync::LazyLock` prints a local file; without `rust-docs` it prints `error: unable to view documentation which is not installed` | `rustup +stable doc --path ...` (1.100.0, has `rust-docs`) and `rustup +1.100.1 doc --path` (no `rust-docs`) |
| `cargo add tokio` with `rust-version = "1.75"` prints the `ignoring tokio@1.54.2` warning and adds 1.53.4 | `cargo add tokio` in a scratch crate |
| Resolver 3 locked 1.53.4 ("Locking 2 packages to highest Rust 1.75 compatible versions"); resolver 2 (edition 2021, no `resolver` key) locked 1.54.2 under the `"1.53.4"` requirement | `cargo tree --depth 1` in the same scratch crate, both manifests |
| `cargo info tokio` prints the version, rust-version, documentation link and the feature list | `cargo info tokio` in a scratch crate |
| The `cargo add` warning names the package, and resolver 2 then locks the newest version (2026-12-20) | `cargo add tokio --features time,sync` in a fresh scratch crate (edition 2021, `rust-version = "1.75"`): `warning: ignoring tokio@1.54.2 (which requires rustc 1.85) to maintain <crate>'s rust-version of 1.75`, `Adding tokio v1.53.4 to dependencies`. `cargo tree` then showed `tokio v1.54.2`. |
| A derive macro behind a feature gives no `configured out` note (2026-12-20) | A scratch crate with `serde = "1"` (locked 1.0.230) and `#[derive(Serialize)]`: ``error: cannot find derive macro `Serialize` in this scope``, ``note: `Serialize` is a trait, not a derive macro``, `help: consider implementing Serialize for your type manually`. After `cargo add serde --features derive` the crate built. |
| A swapped argument to a generic function is E0277, not E0308 (2026-12-20) | First seen when the probe for the wrong-argument row failed: `tokio::time::timeout(async {}, Duration::from_secs(1))` gave ``error[E0277]: `std::time::Duration` is not a future``. The probe now lists E0308, E0061 and E0277. |
| `use crate::config::port;` in `main.rs` for a library item is E0432 `could not find config in the crate root`; `use my_app::config::port;` compiles for a package named `my-app` | `cargo check` in a scratch package of that name |
| A file with no `mod` line: E0433 plus `help: to make use of source file src\parser.rs, use mod parser in this file to declare the module` | The same scratch package |
| `use std::os::unix::fs::PermissionsExt;` is E0433 with a `configured out` note on Windows | `rustc +1.100.1` on a scratch file (the host is Windows, so it cannot be a probe) |
| The E0433 header and label texts in the error table (2026-12-20) | `rustc +1.100.1 --edition 2024` on a scratch file: ``cannot find `nope` in `std` `` with the label ``could not find `nope` in `std` ``, ``cannot find type `HashMap` in this scope`` with `use of undeclared type`, ``cannot find module or crate `serde_json` in this scope`` with `use of unresolved module or unlinked crate` |

### traits-and-types.md

Compile results are in [probes/traits-and-types.md](./probes/traits-and-types.md) (45 blocks). What stays here is diagnostic text that a marker does not pin down. Each run is `rustc +1.100.1 --edition 2024` on a scratch file.

| Claim | Run |
| --- | --- |
| The diagnostic in "Reading a long E0277" | The same code as the FAIL block above it in the skill file. Trimmed: location lines, empty gutter lines, the `help: the trait Debug is conditionally implemented` block and `1 redundant requirement hidden` were removed |
| `match name { "admin" => .. }` on a `String` carries `help: ... .as_str()`; `&u.nick` where `Option<&str>` is wanted carries `help: try using .as_deref()` | Two scratch files |
| Through `&Handle<Conn>` the note reads "Handle<Conn> does not implement Clone, so &Handle<Conn> was cloned instead" | A scratch file |
| The Send notes `required for Arc<RefCell<i32>> to implement Send` and `required by a bound in spawn` | A scratch file |
| The `help:` for E0004 offers a wildcard arm (2026-12-20) | A `match` that misses one variant: `help: ensure that all possible cases are being handled by adding a match arm with a wildcard pattern or an explicit pattern as shown` |
| A bool-returning wildcard `match` also trips `clippy::match_like_matches_macro` (2026-12-20) | The first draft of the FAIL sample in "Exhaustive matches" failed the checker with that unlisted warning. The sample now returns a number. |
| The unsized E0277 carries a `help:` that names the fix (2026-12-20) | `fn sz(x: [u8])`: ``the size for values of type `[u8]` cannot be known at compilation time`` and `help: function arguments must have a statically known size, borrowed slices always have a known size` |

### ownership-and-lifetimes.md

Every FAIL and PASS pair in the skill file and [probes/ownership-and-lifetimes.md](./probes/ownership-and-lifetimes.md) (33 blocks) are compiled by the checker. Run by hand, what a compile cannot show:

| Claim | Run |
| --- | --- |
| `rustc --explain` prints the same text as the error index page | `rustc +1.100.1 --explain E0382` (and the other 12 codes, plus E0594), first lines compared with the downloaded pages |
| A guard that is a temporary is dropped at the end of the `let` statement | Scratch binary: `v.lock().expect(..).clone()` then `v.try_lock().is_ok()` printed `true` (`cargo run`) |
| A poisoned lock returns `Err`, and `unwrap_or_else(PoisonError::into_inner)` still gives the data | Scratch binary: printed `is_err: true`, `value: 2` (`cargo run`) |
| A conflicting `RefCell::borrow_mut` panics | Scratch binary panicked with `RefCell already borrowed` (`cargo run`) |
| Under Clippy, type names in messages are fully qualified (`std::rc::Rc<std::string::String>`), so probe markers quote only the fixed part of a message | `cargo clippy --message-format=json` on a scratch example |
| The `for` loop move carries a note that names `into_iter` (2026-12-20) | `for s in v { .. } v.len()`: E0382 with ``note: the `for` loop is desugared into a call to `std::iter::IntoIterator::into_iter`, which takes ownership`` and `help: consider iterating over a slice` |
| `lifetime may not live long enough` has no code and offers a bound (2026-12-20) | `fn lt<'a, 'b>(a: &'a str, b: &'b str) -> &'a str { b }`: `error: lifetime may not live long enough`, ``help: consider adding the following bound: `'b: 'a` `` |

### errors-and-panics.md

Every sample in the skill file and [probes/errors-and-panics.md](./probes/errors-and-panics.md) (17 blocks) are compiled by the checker. Run by hand, what a compile cannot show. All in a scratch crate with `cargo +1.100.1 ... --offline` unless noted.

| Claim | Run |
| --- | --- |
| `fn main() -> Result<(), E>` prints `Error: ` plus the `Debug` form to stderr and exits with code 1 | `cargo run` on a scratch binary: stderr `Error: ParseIntError { kind: InvalidDigit }`, exit 1 |
| What `fn main() -> anyhow::Result<()>` prints | `cargo run` on the sample from the file with no `port.txt`: stderr `Error: failed to read port.txt`, a blank line, `Caused by:`, the indented OS message (Windows text: `The system cannot find the file specified. (os error 2)`), exit 1 |
| A test that returns `Err` fails | `cargo test` on a scratch example: `parses_with_question_mark --- FAILED`, `Error: ParseIntError { kind: InvalidDigit }` |
| On its own (no `clippy.toml`), `clippy::unwrap_used` fires inside a `#[test]` function | `cargo clippy --example <name> --profile test` in a crate with no `clippy.toml`: `used unwrap() on a Result value` |
| Integer overflow panics in a debug build and wraps in a release build | `cargo run` on a scratch binary: `attempt to add with overflow`; with `--release`: `wrapped to 0` |
| Division by zero panics in every build | `cargo run` on a scratch binary, plain and `--release`: `attempt to divide by zero` both times |
| Slicing a `str` off a char boundary panics | `cargo run` on a scratch binary: `end byte index 2 is not a char boundary; it is inside 'é'` |
| A `RefCell` double borrow panics | `cargo run` on a scratch binary: `RefCell already borrowed` |
| `catch_unwind` catches under unwind, and catches nothing under `panic = "abort"` | `cargo run` on a scratch binary: `caught: true`; with `--config 'profile.dev.panic="abort"'`: the process aborted, the line was never printed |
| An uncaught panic in an `extern "C"` function aborts, even inside `catch_unwind` | `cargo run` on a scratch binary: `thread caused non-unwinding panic. aborting.` |
| `!` as a type is rejected before 1.100 | `rustc +1.98.1 --edition 2024` on a scratch file: `error[E0658]: the '!' type is experimental` |
| Which lint flags which line in the lint samples (`arithmetic_side_effects` fires once for the whole expression; both doc lints fire on `port`) | `cargo clippy --examples --message-format short` on the extracted blocks |
| Under the baseline, `unwrap` in an example is reported and the test key does not cover it (2026-12-20) | A scratch crate with the baseline lint, `allow-unwrap-in-tests = true`, and an `unwrap` in a unit test, in a helper of `tests/*.rs` and in `examples/demo.rs`: `cargo clippy --all-targets` reported only the one in `examples/demo.rs`. With `-- -D warnings` or with `build.warnings` the run exits 101. |
| The exact text of the four `?` messages and the compiler's `.ok()?` hint (2026-12-20) | `rustc +1.100.1 --edition 2024` on a scratch file: the messages quoted in the table of the file, ``use `.ok_or(...)?` to provide an error compatible with `Result<u32, String>` `` and ``use `.ok()?` if you want to discard the `Result<!, ParseIntError>` error information``. The probe pins the messages. |

### escape-hatches.md

Single-crate claims are in [probes/escape-hatches.md](./probes/escape-hatches.md) (32 blocks). What a compile cannot show, run by hand:

| Claim | Run |
| --- | --- |
| The first `find` and `grep` commands in "Finding them" matched their patterns | Git Bash, GNU grep 3.0: 14 hits on a 28-line test file holding every hatch, `target/` skipped, `.ok()` in expression position and `#[expect]` not reported. The diff form was run on `git diff --no-index -U0` output (14 hits) and on `git diff -U0 main... -- '*.rs'` in the worktree (no hits, exit 1). The review showed why that last run proves nothing: `main...` leaves out uncommitted work (see the verification.md rows). Both commands were replaced. |
| `git grep --untracked -nE "$HATCHES" -- '*.rs'`, the command now in the file, prints the file and line, reads untracked files and skips ignored ones (2026-12-20) | The line as extracted from the file, in a scratch repository: 6 hits as `file:line:text`, two of them in untracked files (one path with a space), none from the ignored `target/` folder, exit 0. With a pattern that matches nothing: no output, exit 1. Without `--untracked`: the 4 hits in tracked files only. |
| Miri is not installed on the test machine | `cargo +nightly miri --version`: "'cargo-miri.exe' is not installed for the toolchain". Review: `rustup component list --toolchain nightly --installed` has no `miri` line. |
| `transmute::<u8, bool>` trips `clippy::transmute_int_to_bool` (not claimed in the file) | `cargo clippy --locked` on a scratch example, in a copy of the checker project |

### async.md

Single-crate claims are in [probes/async.md](./probes/async.md) (39 blocks). The rows below are run-time results. All ran in a copy of `reviews/rust-correctness/checks/project/` with its `Cargo.lock`, as scratch examples: `cargo +1.100.1 run -q -p samples-e2024 --example <name> --locked`, tokio 1.54.2, tokio-util 0.7.20, edition 2024.

| Claim | Run |
| --- | --- |
| A blocking call stalls a current-thread runtime | A ticker that prints every 100 ms printed nothing during a 500 ms `std::thread::sleep` and nothing during a 500 ms `std::sync::mpsc` `recv`. It ticked 4 times during a 500 ms `tokio::time::sleep` and during a 500 ms `spawn_blocking`. |
| Blocking starves a multi-thread runtime too | 2 workers, 2 tasks each in a 600 ms `std::thread::sleep`, a third task spawned at 50 ms ran at 600 ms |
| Dropping a `JoinHandle` detaches, `abort` and a panic give a `JoinError`, returning from `#[tokio::main]` cancels tasks | The detached task printed all 3 steps after `drop(handle)`. After `abort`: `is_cancelled=true is_panic=false`. After a panic: `is_cancelled=false is_panic=true`. A task sleeping 200 ms when `main` returned never printed. |
| `block_on` inside a runtime panics | Two scratch examples (`Runtime::new()` then `block_on` inside `#[tokio::main]`, and `Handle::current().block_on`): exit code 101, "Cannot start a runtime from within a runtime. This happens because a function (like `block_on`) attempted to block the current thread while the thread is being used to drive asynchronous tasks." |
| `Handle::block_on` inside `spawn_blocking` returns a value | Printed `value = 7` |
| A future does nothing until awaited | `save()` called and dropped printed nothing, `save().await` printed |
| `read_exact` recreated in a `select!` loop loses bytes, one pinned future does not | Two scratch examples (one with a sleep, one with an interval): the sending side wrote "AB", paused 250 ms, then wrote "CDEFGH". The FAIL shape returned "CDEF". The PASS shape returned "ABCD". |
| `timeout` drops the inner future | The inner future's `Drop` ran, the line after its `.await` did not, `is_err=true` |
| The Send error has no error code | `cargo clippy ... --message-format=json` on four scratch examples: `code` is null in each. The checker cannot assert the absence of a code, so this stays a run. |
| A reference to a local moved into a spawned task is E0597 (not claimed in the file) | A scratch example |
| `drop(guard)` before an `.await` does not make the future `Send` (2026-12-20) | `rustc +1.100.1` on a file with no dependency: a `MutexGuard` dropped with `drop` before the `.await`, passed to a function that needs `Send`: `error: future cannot be sent between threads safely`. The same result as the probe in probes/async.md. |
| The texts of E0728 and of `is not a future` (2026-12-20) | `rustc +1.100.1 --edition 2024` on a scratch file: ``error[E0728]: `await` is only allowed inside `async` functions and blocks``, and ``error[E0277]: `u32` is not a future`` with ``help: remove the `.await` `` |

### edition-2024.md

Per-edition compile results are in [probes/edition-2024.md](./probes/edition-2024.md) (41 blocks). These are one-off runs that a compiled block cannot show. One run used cargo 1.98.1.

| Claim | Run |
| --- | --- |
| `cargo new` writes `edition = "2024"` | `cargo new` for a binary and with `--lib`, then read `Cargo.toml` |
| `rust-version 1.70 is incompatible with the version (1.85.0) required by the specified edition (2024)` | `cargo generate-lockfile` on a 2024 package with `rust-version = "1.70"` |
| `unsafe_op_in_unsafe_fn` is a warning (not an error) with code E0133 on 2024, silent on 2021 | `rustc --edition 2024` and `--edition 2021` with `--error-format=short` on a scratch file printed `warning[E0133]` on 2024 only |
| The manifest messages for `[project]`, `dev_dependencies`, `default_features` on 2024, and the deprecation warnings on 2021 | `cargo check --offline` on a scratch crate |
| `if let` scope at run time: 2021 panics `RefCell already borrowed`, 2024 prints `filled with 1` | Built and ran a scratch file on both editions |
| Tail expression drop order: 2021 `drop local` then `drop temporary in tail`, 2024 the reverse | Built and ran a scratch file on both editions |
| `expr` fragment: 2021 prints `const rule / const rule`, 2024 prints `expr rule / const rule` (the second is the `expr_2021` macro) | Built and ran a scratch file on both editions |
| Resolver 3 prefers versions that fit `rust-version` | `cargo generate-lockfile` with `rust-version = "1.70"`: resolver 3 locked tokio 1.47.5 (`available: v1.54.2, requires Rust 1.85`), resolver 2 locked 1.54.2 |
| `gen` blocks: E0658 `gen blocks are experimental` on 2024 | `rustc --edition 2024` on a scratch file |
| Inherited `default-features = false`: a 2024 member gets no default features, a 2021 member keeps them with the warning quoted in the Guide | `cargo tree -e features` on a scratch workspace |
| The same manifest is rejected by Cargo 1.98.1: `` `default-features = false` cannot override workspace's `default-features` `` | `cargo +1.98.1 tree -p <member> -e features --offline` |
| What `cargo fix --edition` rewrote and left alone | `cargo fix --edition --allow-no-vcs` on a scratch 2021 crate with every habit. Log: `Fixed Cargo.toml (2 fixes)`, `Fixed src\lib.rs (10 fixes)`, two warnings left (`relative drop order changing in Rust 2024`, `creating a shared reference to mutable static`). `edition` stayed 2021. The comment it writes above `set_var` says `FIXME` (the Guide's example says `TODO`) |
| `cargo fix --edition` refuses a tree with uncommitted changes (2026-12-20) | `cargo fix --edition` in a scratch git repository with modified files: `error: the working directory of this package has uncommitted changes, and cargo fix can potentially perform destructive changes; if you'd like to suppress this error pass --allow-dirty, or commit the changes to these files`, then the list of dirty files. The run in the row above passed `--allow-no-vcs` because its crate was not in a repository. |
| After setting `edition = "2024"` the build fails on the `static mut` reference, and the untouched doc test fails with the `gen` keyword error | `cargo build` and `cargo test` on the same scratch crate |
| `clippy::undocumented_unsafe_blocks` fires on the `unsafe {}` blocks cargo fix wrote | `cargo clippy -- -W clippy::undocumented_unsafe_blocks` on the same scratch crate |
| `style_edition = "2021"` is a valid value | `rustfmt +1.100.1 --style-edition 2021 --check` accepted it, `2022` was refused |
| No edition after 2024 on this toolchain | `cargo new --edition 2027` lists 2015, 2018, 2021, 2024. `rustc --edition future`: `the latest edition supported by this Rust version is 2024` |

### std-replacements.md

Single-crate claims are in [probes/std-replacements.md](./probes/std-replacements.md) (25 blocks). These are one-off runs that a compiled block cannot show.

| Claim | Run |
| --- | --- |
| Slice `get_disjoint_mut` returns `Err(OverlappingIndices)` and `Err(IndexOutOfBounds)` | Built and ran a scratch file |
| `-Znext-solver` is refused on stable | `rustc +1.100.1 -Znext-solver`: `the option Z is only accepted on the nightly compiler` |
| Cargo script refusals | `cargo +1.100.1 <file>.rs`: `error: running the file <file>.rs requires -Zscript`. `cargo +1.100.1 -Zscript <file>.rs`: `error: the -Z flag is only accepted on the nightly channel of Cargo, but this is the stable channel`. rustc on the same file: E0658 `frontmatters are experimental` |
| `cargo::unused_dependencies` warns by default and skips dev-dependencies | `cargo check` and `cargo check --all-targets` on a scratch crate: `warning: unused dependency thiserror`, note `cargo::unused_dependencies is set to warn by default`. The unused dev-dependency `tokio-util` was never reported |
| `build.warnings = "deny"` | `cargo check --config 'build.warnings="deny"'`: `error: warnings are denied by build.warnings configuration`, exit 101. The run also fails on Cargo's own lint warning. An earlier draft of this row said that warning "stayed a warning"; that was wrong. On a crate whose only warning is an unused `anyhow`, `cargo check --config 'build.warnings="deny"'` exited 101, and so did `CARGO_BUILD_WARNINGS=deny cargo clippy --all-targets`. Two separate runs on 1.100.1, on 2026-12-20. |
| `cargo::unused_dependencies` is silent when `rust-version` is below 1.79 (2026-12-20) | An unused `anyhow` in a scratch crate: `warning: unused dependency` with no `rust-version` and with `rust-version = "1.85"`, no warning with `rust-version = "1.75"` |
| E0015 on a `static` carries a note that names `LazyLock` (2026-12-20) | `rustc +1.100.1 --edition 2024` on a scratch file with `static M: HashMap<u32, u32> = HashMap::new();`: `error[E0015]: cannot call non-const associated function ... in statics`, ``note: consider wrapping this expression in `std::sync::LazyLock::new(\|\| ...)` `` |
| The unstable feature names and the `Infallible` conflict (2026-12-20) | One scratch file on `rustc +1.100.1`: E0658 with `once_cell_try` for `OnceLock::get_or_try_init`, `int_roundings` for signed `div_ceil`, `random` for `std::random`, `allocator_ext` for `VecDeque::new_in` and `Rc::new_in`. An impl for `Infallible` beside one for `!`: E0119. |
| `cargo add`, `remove`, `info` are built in. `cargo publish --workspace` exists | `cargo --list`, `cargo publish --help` |
| Only `wasm32-wasip1`, `-wasip1-threads`, `-wasip2`, `-wasip3` exist, no `wasm32-wasi` | `rustc --print target-list` |
| Resolver 3 fallback | `cargo generate-lockfile` with `rust-version = "1.70"` and `resolver = "3"` locked tokio 1.47.5 with the note `available: v1.54.2, requires Rust 1.85` (the same run as in edition-2024.md) |

### toolchain-and-lints.md

This file has no probe. Its claims about Cargo, workspaces and lint levels need a manifest or a workspace, so they are runs. Each row is a scratch crate or scratch workspace.

| Claim | Run |
| --- | --- |
| Feature unification: passes with `--workspace`, fails alone with E0425 and "the item is gated behind the `json` feature" | Scratch workspace: `cargo check --workspace` (ok), `cargo check -p <member>` (E0425) |
| `cargo tree -e features -i <dep>` shows which member enables a feature | The same workspace: `cargo tree -e features -i <dep> --workspace` |
| A member with no `[lints]` table is not linted by `[workspace.lints]`, and Cargo warns ``missing `[lints]` to inherit `[workspace.lints]` `` (`cargo::missing_lints_inheritance`, warn by default) | The same workspace: `cargo clippy --workspace` reported `unwrap_used` in one member only |
| Inherit plus override is rejected: ``cannot override `workspace.lints` in `lints`, either remove the overrides or `lints.workspace = true` and manually specify the lints`` | Scratch workspace: `cargo check -p <member>` |
| ``this virtual manifest specifies a `lints` section, which is not allowed`` | Scratch virtual workspace: `cargo check` |
| ``virtual workspace defaulting to `resolver = "1"` despite one or more workspace members being on edition 2024`` | The same virtual workspace: `cargo check` |
| ``package ID specification `nope` did not match any packages`` | The same virtual workspace: `cargo check -p nope` |
| `rustc 1.100.1 is not supported by the following package:` and `--ignore-rust-version` builds anyway | Scratch crate with `rust-version = "1.101"` |
| `rust-version 1.75 is incompatible with the version (1.85.0) required by the specified edition (2024)` | Scratch crate with edition 2024 and `rust-version = "1.75"` |
| `rust-toolchain.toml` with `channel = "1.98.1"` switches `cargo --version` to 1.98.1, and `cargo +1.100.1` overrides it | Scratch crate |
| `cargo::unused_dependencies` is stable and warns by default; `deny` makes it an error; `[lints.cargo]` works on stable | Scratch crate: `cargo check` |
| `missing_lints_inheritance` is silent when the member's `rust-version` is below 1.79 (2026-12-20) | A scratch workspace with `[workspace.lints]` and a member with no `[lints]` table: the warning with `rust-version = "1.85"`, none with `rust-version = "1.75"`. With an empty `[lints]` table: none. |
| `lint_groups_priority`: `cargo check` is silent, `cargo clippy` errors with ``lint group `pedantic` has the same priority (0) as a lint`` and "`#[deny(clippy::lint_groups_priority)]` on by default"; `priority = -1` fixes it | Scratch crate |
| ``unexpected `cfg` condition value: `jsno` `` and ``unexpected `cfg` condition name: `loom` ``; `check-cfg = ['cfg(loom)']` silences the second | Scratch crate: `cargo check` |
| Clippy 0.1.100 has 832 lints, 495 on by default; the group sizes in the table; equal to the stable web list minus its 17 deprecated entries | `clippy-driver +1.100.1 -W help`, counted with a node script; compared name by name with the parsed web list |
| `#![warn(clippy::restriction)]` and `restriction = "warn"` in `[lints]` both fire `blanket_clippy_restriction_lints`; `clippy::all` is accepted and implies it | Scratch crate: `cargo clippy` |
| `clippy::all` and `clippy::default` are both accepted as a group name (2026-12-20) | `#![allow(clippy::all)]` and then `#![allow(clippy::default)]` on a crate that trips `unnecessary_map_or`: `cargo clippy` clean both times, with no warning about the group name. `clippy-driver -W help` lists `clippy::default` with 495 lints and no `clippy::all`. |
| The group of each lint the skill names (2026-12-20) | The group lines of `clippy-driver +1.100.1 -W help`, searched for 43 lint names: each is in the group the files give |
| `--all-features` fails on a crate with a `compile_error!` behind two features; `--features rustls` and `--no-default-features --features native-tls` pass | The same scratch crate |
| `[lints]` flags come before `RUSTFLAGS` on the rustc line; `RUSTFLAGS="-D unused_mut"` and `cargo clippy -- -W unused_mut` override `[lints] unused_mut = "allow"`; a source `#![warn(unused_mut)]` overrides `[lints]`; `-D warnings` leaves an allowed lint silent; `#[allow(unsafe_code)]` under `[lints] unsafe_code = "forbid"` is E0453 | Scratch crate: `cargo check -v` and variants |
| `CARGO_BUILD_WARNINGS=deny` ends with ``error: warnings are denied by `build.warnings` configuration`` | The same scratch crate |
| `allow-unwrap-in-tests = true` silences `unwrap_used` in `#[test]` functions, in helper functions of a `#[cfg(test)]` module and of a `tests/*.rs` file, and not outside tests; `allow-expect-in-tests` does the same for `expect_used` | Scratch crate: `cargo clippy --all-targets` and `cargo clippy --examples --profile test`, with and without the key |
| Plain `cargo clippy` reports nothing from test code | The same scratch crate: `cargo clippy` |
| An edit to `clippy.toml` alone does not rerun Clippy (old warnings are replayed) | The same scratch crate: created, then edited `clippy.toml` three times without touching sources; the output was unchanged until a source file was touched |
| A misspelt `clippy.toml` key is an error (`unknown field name`) | The same scratch crate |
| Clippy reads `rust-version` with no `clippy.toml` (`incompatible_msrv` fired for `LazyLock` at 1.75); when `msrv` differs it warns ``the MSRV in `clippy.toml` and `Cargo.toml` differ; using `1.80.0` from `clippy.toml` `` | The same scratch crate |
| `allow_attributes` and `allow_attributes_without_reason` are silent at `rust-version = "1.80"` and fire at `1.81` and with no `rust-version` | Scratch crate |
| `cargo fmt --check` prints a diff and exits 1 on unformatted code | Scratch crate |
| Stable rustfmt cannot format a line range, and `cargo fmt --check` prints each hunk with its file and line (2026-12-20) | `rustfmt +1.100.1 --check --file-lines ...`: `Unrecognized option: 'file-lines'`. `cargo fmt --check -p <member>` on a file with two unformatted functions: two hunks, each under `Diff in <file>:<line>:`. `rustfmt --help` lists `--edition` and `--style-edition`. |
| A virtual manifest with `members = []` cannot be a `rust-manifest` sample (`The manifest is virtual, and the workspace has no members`) | Scratch workspace: `cargo clippy --offline` |

### testing.md

This file has no probe. Its samples are compiled by the checker as tests. The rows below are what running the tests shows.

| Claim | Run |
| --- | --- |
| The sample in "Where tests live" is clean | Pasted into the `src/lib.rs` of a scratch crate with the baseline lints and `clippy.toml`: `cargo clippy --all-targets -- -D warnings` clean, `cargo test` 1 passed. The checker compiles this sample too: no sample in testing.md is skipped, no block in the skill carries a skip marker, and the checker reports 10 blocks for the file. |
| An integration test in a binary-only crate fails with E0432 | A scratch crate with only `src/main.rs`, and a `tests/api.rs` that imports a function from the crate by name: ``error[E0432]: unresolved import `<crate>` `` |
| A doc test in a binary-only crate never runs | The same crate with a doc test asserting `1 == 2`: `cargo test` green with no Doc-tests section; `cargo test --doc` printed ``error: no library targets found in package `<crate>` `` |
| Doc tests see only the public API | A doc test calling a private function: ``error[E0603]: function `hidden` is private`` |
| Doc test tags behave as the table says; `compile_fail` passes on a typo | `cargo test --doc` on blocks tagged none, `compile_fail`, `no_run`, `should_panic`, `ignore`: reported `ok`, `compile fail ... ok`, `compile ... ok`, `ok`, `ignored`. A `compile_fail` block calling a function that does not exist: `ok` |
| Each narrow-run flag | `cargo test --lib adds`, `-- --exact tests::adds`, `-- --exact adds` (0 tests, exit 0), `-- --nocapture`, `-- --no-capture` (also on 1.98.1), `-- --ignored`, `-- --include-ignored`, `--test api`, `--doc`, `-- --test-threads=1`; the flags were also read from `cargo test --lib -- --help` |
| What each assertion prints on failure | Four failing tests comparing `Some(::1)` with `Some(127.0.0.1)`: the output lines were copied into the table |
| A `Result` test fails on `Err`; a bare `#[should_panic]` passes on an unrelated panic; `expected` must be a substring | A test returning `Err(ParseIntError)`: FAILED with `Error: ParseIntError { kind: InvalidDigit }`. A bare `#[should_panic]` on a divide by zero: ok. A wrong `expected`: FAILED with `note: panic did not contain expected string` |
| `#[test]` on an `async fn` is an error | `rustc --edition 2024 --test`: `error: async functions cannot be used for tests` |
| The scope of `allow-unwrap-in-tests` | Baseline lints, `cargo clippy --all-targets`: without `clippy.toml`, `unwrap_used` fired in a `#[cfg(test)]` helper, a unit test, `tests/api.rs` and `tests/common/mod.rs`. With the key only the non-test function still warned. |
| `incompatible_msrv` does not flag `assert_matches!` | A crate with `rust-version = "1.85"`: Clippy warned on `Result::flatten` (1.89) but not on `assert_matches!` |
| The four "prove nothing" tests pass or are ignored, and every PASS test passes | All test functions from the file in one crate: `9 passed; 0 failed; 1 ignored` |

### SKILL.md

Added on 2026-12-20. Two messages in the symptom table of SKILL.md are not the text of a marker, a probe or a run above, so each was run once with `rustc +1.100.1 --edition 2024` on a scratch file.

| Claim | Run |
| --- | --- |
| `todo!()` panics with `not yet implemented` | A `main` that calls `todo!()`: the binary panicked with `not yet implemented` |
| A stale `#[expect]` prints `warning: this lint expectation is unfulfilled` | `#[expect(unused_variables)]` on an empty `main`: that warning |

Rows added after review. Each symptom row that was added to or changed in SKILL.md on 2026-12-20 quotes text that a marker, a probe or a run pins:

| Claim | Run |
| --- | --- |
| The gate line in step 6 and in the checklist | The `build.warnings` rows under verification.md |
| ``Blocking waiting for file lock on build directory`` is still the text after the 1.100 build directory change | Two `cargo check` runs started five seconds apart on a crate with a slow build script: the second printed that line and then finished |
| E0432 `could not find x in the crate root` and E0432 on the crate's own name in `tests/*.rs` | A scratch binary package: ``unresolved import `crate::config` `` with ``could not find `config` in the crate root``, and in `tests/cli.rs` ``unresolved import `my_app` `` with `use of unresolved module or unlinked crate` |
| The rows for plain E0599, wrong arguments, the derive macro, the unsized type, E0004, the `for` loop move, the lifetime error, `?`, E0728, E0015 and the unused warnings | The probe blocks and runs listed under the file each row points to |
| The description is at most 1024 characters | `node reviews/all-skills/checks/check-frontmatter.mjs`: `ok    skills/rust-correctness/SKILL.md` (1021 characters) |

## Not run

The model tasks in [tasks.md](./tasks.md). They have not been run.

Tools that were not installed on the test machine. Nothing was installed for this work, so every statement about them rests on their own docs:

- Miri. `cargo +nightly miri --version` says the component is not installed.
- cargo-semver-checks, cargo-deny, cargo-audit and cargo-nextest.
- cargo-machete and cargo-udeps.
- `jq`. The `cargo metadata` pipeline in names-and-paths.md uses `tr` and `grep` instead.
- The `rust-docs` component for the pinned 1.100.1 toolchain. `rustup doc --path` was run on stable 1.100.0.

Crates that are not in the checker project, so nothing that needs them was compiled:

- `async-trait` and `trait-variant`. They were compiled in a scratch crate on 2026-12-29, see the deep check below.
- The third-party crates in the "Old habit" cells of std-replacements.md. Each was only confirmed to exist on docs.rs.

Toolchains that were not installed:

- A Cargo older than 1.97, for `build.warnings`. The claim that an older Cargo ignores the key rests on the Cargo Book line "Respected as of 1.97". The oldest Cargo tried was 1.98.1, which honours it.
- Rust 1.82, for the edition-2024.md PASS sample that needs "1.82 or later".
- A toolchain older than 1.96, for `assert_matches!`.
- The release before each "Since" version in std-replacements.md. Only 1.100.1 compiled those APIs.

Platforms not tried:

- Every run here was on Windows 11, host `x86_64-pc-windows-msvc`. Nothing was run by hand on macOS or Linux. The CI job for this skill runs both checkers on `ubuntu-latest`. On 2026-12-20 the first CI run of this job on `ubuntu-latest` passed with the same numbers as the Windows runs: 366 blocks checked, 171 must compile clean, 195 must fail as marked, 2 manifest samples, and the structure check passing. The diff sweep and the `git grep` line were run on Linux on 2026-12-29, see the deep check below. The rustup checks were not run on Linux, and nothing was run on macOS.
- The "Before the first edit" block and the rustup checks in verification.md were run only in Git Bash.
- The rustup behaviour was seen on rustup 1.29.4 on Windows only.
- The OS message in the anyhow output is the Windows text.
- `CommandExt::before_exec` is Unix only, so no block compiles it.
- Runtimes other than Tokio.

Rust 1.101.0 is not installed on the test machine. CI compiles the samples on it, see the review section below. The runs above were not repeated on it.

## Deep check, 2026-12-29

Same machine. Toolchains: 1.100.1, 1.98.1 and nightly 1.102.0 (995a63205 2026-12-14). Rust 1.101.0 came out on 2026-12-24 and sits between 1.100.1 and that nightly. Scratch crates were outside the repository, and the Linux runs were in throwaway containers.

### The checker on other toolchains and crates

| Run | Result |
| --- | --- |
| 1.100.1, before any edit | 366 blocks, all as marked |
| Nightly, before any edit | One problem: `expected clippy::manual_is_multiple_of` on the "old habits" sample in std-replacements.md |
| Nightly, after the edits | 366 blocks, all as marked |
| 1.100.1, after the edits | 366 blocks, all as marked |
| 1.98.1 | 24 problems, each one a thing the skill dates to 1.99 or 1.100 (`!`, `DropGuard`, allocators, never type fallback, the deprecated integer modules, `[lints.cargo]`) |
| 1.100.1 with tokio 1.55.1 and thiserror 2.0.27, from `cargo update` in a copy | 366 blocks, all as marked |
| Planted errors in a copy: `read_to_endd` in a PASS sample, a misspelt lint in the manifest sample | Exit 1 each: E0599, and `unknown lint: clippy::missing_errors_docs` |

### PASS samples, run and not only compiled

Every PASS sample in `resources/` with a result to check was put in its own crate with assertions.

| Sample | Result |
| --- | --- |
| `through_pipe`, as it was | Returned for 1000 and 4096 bytes. Hung for 4097, 65536, 65537 and 1048576 bytes. |
| `through_pipe`, now | Returns for every one of those lengths |
| `append_line`, two handles on one file | Opened with `write(true)`: the file held only `second`. With `append(true)`: `Access is denied` from `lock`. With `read(true).append(true)`: both lines. |
| The `read_exact` sample in async.md marked FAIL that compiles | It lost the first bytes, as the text says. The PASS version returned them all. |
| The rest | As the text says |

### Claims

| Claim | Run |
| --- | --- |
| The 52 std versions | One function per API with `msrv = "1.0.0"` in `clippy.toml`: `incompatible_msrv` printed the version the skill gives for each |
| `allow-unwrap-in-tests` and a helper in `tests/*.rs` | Single package: reported on 1.98.1, silent on 1.100.1 and nightly. Member of a workspace: reported on all three, from the root and from inside the member. The two rows above that say "a `tests/*.rs` file" were single packages. |
| `module_name_repetitions` is not in `pedantic` | `clippy-driver +1.100.1 -W help` lists it under `restriction`. With `pedantic` on, the same warnings appear with and without `module_name_repetitions = "allow"`. The row above on lint groups did not catch this. |
| Clippy and a literal divisor | `n % 2 == 0`, `n % 3 == 0` and `n % d == 0`: all three reported on 1.98.1 and 1.100.1, only the last on nightly |
| `let _ = DropGuard::new(..)` | The cleanup printed before the next line ran. 1.100.1 is silent. Nightly: `error: non-binding let on a DropGuard`. |
| `cargo fmt --workspace` | `error: unexpected argument '--workspace' found`. Plain `cargo fmt --check` at a root that is also a package reported the member's file too. |
| Cooldown of 7 days on 1.100.1 | `cargo add tokio` took 1.55.0 (`available: v1.55.1, published 40 hours ago`). `cargo add tokio@1.55.1` failed with the `CARGO_RESOLVER_INCOMPATIBLE_PUBLISH_AGE=allow` hint. |
| Cargo's own lints start at `rust-version` 1.79 | `unused_dependencies` and `missing_lints_inheritance`: silent at 1.78, both warn at 1.79 |
| `cargo add` of a crate that is in `[workspace.dependencies]` | It wrote `anyhow.workspace = true` |
| `cargo info` with an older lock | tokio locked at 1.53.4: `version: 1.53.4 (latest 1.55.1)` |
| `cargo publish --workspace --dry-run` | Packaged and verified the member |
| `MIN / -1` in a release build | `attempt to divide with overflow`. `checked_div` gave `None`. |
| The `RwLock` version of `fill` | Edition 2021 was still hanging after 20 seconds, three times out of three. Edition 2024 finished. |
| Combined doc tests | `Location::caller().line()` was 3 on 2021 and 6 on 2024. `type_name` was `rust_out::..` and then `doctest_bundle_2024::..`. With `standalone_crate` both were as on 2021. |
| A nested `include_str!` in a README doc test | 2021 read the file next to the `.rs` file, 2024 the one next to the README |
| `#[non_exhaustive]` from another crate | A `match` naming every variant: E0004, `_` not covered |
| `trait_variant::make` and `#[async_trait]` | Compiled and run, spawned and behind `Box<dyn Trait>` |
| Tokio test features | Without `rt`, without `macros`, `multi_thread` without `rt-multi-thread` and `start_paused` without `test-util` each fail to compile. With the feature each passes. |
| The deny flag in other shells | PowerShell and cmd both exit 101 with the line as written |

### The stub sweep

One scratch repository with 9 expected hits. Every line of output was compared by checksum.

| Setup | Old block | Block now |
| --- | --- | --- |
| Git Bash with GNU awk. Alpine with BusyBox awk and mawk. Ubuntu with mawk and the BSD awk. bash 3.2. | 9 | 9 |
| `diff.external` set | 0 | 9 |
| `color.ui=always` | 0 | 9 |
| `diff.noprefix=true` | 9, with the first letters of each path cut off | 9 |
| Run from `tests/` | 7 | 9 |
| An untracked `src/é.rs` holding a `todo!()` | Not reported, one line on stderr | Reported |
| A clean tree | 0 | 0 |

### Links and quotes

303 addresses in the skill: all 200, no redirect, every anchor found. Each sentence in quotation marks in `resources/` was searched for in the pages its file cites. All that quote a page were found.

### After review, 2026-12-29

A reviewer broke two of the fixes above. Each case was reproduced on the old text, then run on the text now in the files.

| Case | Before | Now |
| --- | --- | --- |
| `through_pipe`, 1 MiB message, the second read fails | Hung (5 second limit) | Returns the read error |
| The same, but the read panics | Hung | The panic comes through |
| The first read fails, 5,000,000 bytes and 10 bytes | Not run | Returns the read error |
| `through_pipe`, 0, 1, 4096, 4097, 65537 and 5,000,000 bytes | Intact | Intact |
| Sweep with a `textconv` driver on `*.rs` | 0 hits of 7 | 7 |
| Sweep with `diff.relative=true`, from `tests/` | 3 | 7 |
| Sweep with `diff.interHunkContext=5` | 7, wrong line numbers | 7, right ones |
| All three together, from `tests/` | 0 | 7 |
| Sweep with `GIT_DIFF_OPTS=-u5` | 7, wrong line numbers | 7, right ones |
| Sweep with `*.rs -diff` in the attributes | 0 | 7 |
| Sweep from `tests/`: the paths | Two styles, from the root and from the folder | All from the root |
| Sweep with a 5 MB random untracked file and a changed binary | Not run | 7, about 2 seconds |
| The `git grep` line in escape-hatches.md, from `tests/` | 1 hit of 6 | 6 |
| `cargo --list` with `CARGO_TERM_COLOR=always`, counting four known commands | 0 | 4 |

The scratch repository for these has 7 expected hits. "Now" output was identical by checksum in every sweep case, in Git Bash with GNU awk, on Ubuntu with mawk and the BSD awk, and on bash 3.2 with BusyBox awk. The binary, `git grep` and `cargo --list` rows ran in Git Bash only.

The pin moved to 1.101.0. [CI on `ubuntu-latest`](https://github.com/LeahyCC/claude-skills/actions/runs/52519746054) printed:

```text
clippy 0.1.101 (4fe83d837d 2026-12-22)
366 blocks checked: 171 must compile clean, 195 must fail as marked
2 manifest samples loaded by cargo
All Rust samples behave as marked.
```

The reviewer reports the same output from their own 1.101.0 install on Windows.
