# Toolchain and lints

What to read in a project before changing it (edition, minimum Rust version, toolchain, workspace, features), how lint levels work, and the lint baseline this skill proposes for a project that has no lint policy.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Read the project first
- Workspaces
- Cargo features
- Lint levels
- The lints table
- Clippy groups
- The baseline
- Optional extras
- clippy.toml
- rustfmt
- What not to do
- Checklist

## Read the project first

| File | Key | What it decides |
| --- | --- | --- |
| `Cargo.toml` | `edition` | The language rules for every target in the package. Edition 2024 needs Rust 1.85. See [edition-2024.md](./edition-2024.md). |
| `Cargo.toml` | `rust-version` | The oldest toolchain the package supports. Cargo refuses to build on an older one, and Clippy reads it. |
| `rust-toolchain.toml` | `channel` | The toolchain rustup runs in this directory and below: `stable`, `beta`, `nightly` or a version such as `1.85.0`, with an optional date. If it is not installed, the first `cargo` call downloads it: see [verification.md](./verification.md#before-the-first-edit). |
| `rust-toolchain.toml` | `components` | Extra components rustup installs with that toolchain, for example `clippy` and `rustfmt`. |
| `Cargo.lock` | | The exact version of every dependency. Cargo maintains it. Do not edit it by hand. |
| `Cargo.toml` | `resolver` | `"3"` (the edition 2024 default, needs 1.84) prefers dependency versions whose `rust-version` is not newer than the package's. `"2"` is the edition 2021 default. |

Judgement: do not raise the `edition`, the `rust-version` or the toolchain `channel` as a side effect of another task. If a fix needs a newer Rust than `rust-version`, it is the wrong fix for this crate: use the older form from [std-replacements.md](./std-replacements.md), or ask. A `+toolchain` argument (`cargo +nightly test`) beats `rust-toolchain.toml`. Do not use it to get around a pinned toolchain.

Source: [The Manifest Format](https://doc.rust-lang.org/stable/cargo/reference/manifest.html), [Rust Version](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html), [Dependency Resolution](https://doc.rust-lang.org/stable/cargo/reference/resolver.html), [Overrides](https://rust-lang.github.io/rustup/overrides.html), [Cargo.toml vs Cargo.lock](https://doc.rust-lang.org/stable/cargo/guide/cargo-toml-vs-cargo-lock.html)

## Workspaces

A root `Cargo.toml` with `[workspace]` and no `[package]` is a virtual manifest. Commands run there act on every member, or on `default-members` if that key is set. Use `-p <name>` for one member (the `[package] name`, not the folder) and `--workspace` for all of them.

Members inherit only what they ask for: `edition.workspace = true` for a `[workspace.package]` key, `anyhow.workspace = true` for a `[workspace.dependencies]` entry, `[lints] workspace = true` for `[workspace.lints]`. A workspace dependency cannot be `optional`: the member adds that, and the `features` it lists are added to the workspace's. This root also holds a package:

<!-- rust-manifest -->
```toml
[workspace]
resolver = "3"

[workspace.package]
edition = "2024"

[workspace.dependencies]
anyhow = "1"

[workspace.lints.clippy]
unwrap_used = "warn"

[package]
name = "ledger"
version = "0.1.0"
edition.workspace = true

[dependencies]
anyhow.workspace = true

[lints]
workspace = true
```

Messages are from Cargo 1.100.1.

| Symptom | Cause | Fix |
| --- | --- | --- |
| A member is never linted by the workspace rules. Since 1.100: ``warning: missing `[lints]` to inherit `[workspace.lints]` `` (Cargo lint `missing_lints_inheritance`, silent when the member's `rust-version` is below 1.79) | The member has no `[lints]` table, so it inherits nothing | Add `[lints]` with `workspace = true`. An empty `[lints]` table says the opt-out is deliberate. |
| ``cannot override `workspace.lints` in `lints` `` | The member has `workspace = true` and its own lint entries | Inheritance is all or nothing. The Cargo Book describes no mixed form and Cargo rejects one. Change a level in code with an attribute, or list every lint in the member. |
| ``this virtual manifest specifies a `lints` section, which is not allowed`` | `[lints]` at a virtual root | Use `[workspace.lints]` and opt each member in |
| ``package ID specification `x` did not match any packages`` | `-p` got a folder name or a typo | Read the member's `[package] name` |
| ``virtual workspace defaulting to `resolver = "1"` `` | A virtual manifest has no edition to infer the resolver from | New workspace: set `resolver = "3"`. Existing one: report it, because the resolver changes which versions are picked. |
| `rustc 1.100.1 is not supported by the following package:` | `rust-version` is newer than the running toolchain | Use the toolchain the project pins. `--ignore-rust-version` only hides it. |
| `rust-version 1.75 is incompatible with the version (1.85.0) required by the specified edition (2024)` | The edition needs a newer Rust than `rust-version` allows | Keep both as they were. Raising either is the owner's decision. |

Source: [Workspaces](https://doc.rust-lang.org/stable/cargo/reference/workspaces.html), [Specifying Dependencies](https://doc.rust-lang.org/stable/cargo/reference/specifying-dependencies.html), [Lints](https://doc.rust-lang.org/stable/cargo/reference/lints.html)

## Cargo features

- Features are additive. Cargo builds a dependency once, with the union of the features every dependent asks for. Enabling a feature must not remove anything.
- "When building multiple packages in a workspace (such as with `--workspace` or multiple `-p` flags), the features of the dependencies of all of those packages are unified." A crate can lean on a feature that only a sibling turns on.
- `default-features = false` on a dependency does not turn the defaults off if any other dependent leaves them on.
- An optional dependency creates a feature of the same name, unless a `[features]` entry names it with `dep:` (since 1.60). The manifest under [The lints table](#the-lints-table) shows both.
- `--all-features` turns on every feature of the selected packages. It fails on a crate whose features exclude each other (a `compile_error!` behind `cfg(all(feature = "a", feature = "b"))`). Build those with explicit `--features` sets.

FAIL. In a scratch workspace on 1.100.1, crate `a` enables `common/json` and crate `b` uses it without asking. `cargo check --workspace` passes. Alone, `b` fails:

```text
$ cargo check -p b
error[E0425]: cannot find function `to_json` in crate `common`
note: found an item that was configured out
5 | #[cfg(feature = "json")]
  |       ---------------- the item is gated behind the `json` feature
```

PASS. Each crate names the features it uses: `common = { workspace = true, features = ["json"] }` in `b`. For "the item exists but its feature is off" in a third-party crate, see [names-and-paths.md](./names-and-paths.md).

| Command | Use |
| --- | --- |
| `cargo check -p <crate>` | Prove one member builds with only its own features |
| `cargo check --no-default-features` | Prove the crate builds with its defaults off |
| `cargo check --features "a b"` | Enable named features. In a workspace: `-p x --features x/a` |
| `cargo tree -e features -i <dep>` | Show which crate enables each feature of `<dep>` |

Source: [Features](https://doc.rust-lang.org/stable/cargo/reference/features.html), [Dependency Resolution](https://doc.rust-lang.org/stable/cargo/reference/resolver.html)

## Lint levels

| Level | Effect | Set by |
| --- | --- | --- |
| `allow` | Silent | Attribute, `-A`, `[lints]` |
| `expect` | Silent, and warns (`unfulfilled_lint_expectations`) if the lint does not fire. Since 1.81. | Attribute only |
| `warn` | Warning | Attribute, `-W`, `[lints]` |
| `force-warn` | Warning that nothing can lower, not even `--cap-lints` | `--force-warn` only |
| `deny` | Error. A later or inner attribute can lower it. | Attribute, `-D`, `[lints]` |
| `forbid` | Error. Trying to lower it in code is itself an error (E0453). | Attribute, `-F`, `[lints]` |

Which source wins, checked on 1.100.1:

1. An attribute in code beats the `-A`, `-W` and `-D` flags, and the innermost attribute wins. It does not beat `-F`, `--force-warn` or `--cap-lints`.
2. Cargo turns `[lints]` into flags on the rustc command line. `RUSTFLAGS` and the arguments after `cargo clippy --` come later on that line, and for one lint the later flag wins.
3. `-D warnings` raises only lints that would warn. A lint set to `allow` stays silent.
4. Cargo passes `--cap-lints allow` for dependencies, so their warnings never show and never fail the build.

To make a run fail on warnings, do it where the build is run, not in source: the one rule is in [verification.md](./verification.md#denying-warnings).

`forbid` cannot be undone further in. This fails even though the inner attribute carries a reason:

<!-- rust-expect: E0453 -->
```rust
#![forbid(unsafe_code)]

#[expect(unsafe_code, reason = "FFI wrapper")]
pub fn read_port() {}
```

Use when: `forbid` suits a guarantee the whole crate makes, such as no `unsafe`.
Not when: one module needs an exception. Use `deny`, because `forbid` allows none.

Source: [Lint Levels](https://doc.rust-lang.org/stable/rustc/lints/levels.html)

## The lints table

`[lints]` (since 1.74) has one table per tool: `[lints.rust]`, `[lints.clippy]`, `[lints.rustdoc]`, and `[lints.cargo]` for Cargo's own lints (since 1.100). The key is the lint name without the tool prefix, with underscores. The table applies to the package only, never to dependencies.

Cargo ignores the order of the keys. `priority` decides: lower numbers are passed first, so higher numbers override them. The default is 0.

FAIL. A group and one of its lints at the same priority. `cargo check` says nothing. `cargo clippy` stops with ``error: lint group `pedantic` has the same priority (0) as a lint`` (`clippy::lint_groups_priority`, correctness, deny):

```toml
[lints.clippy]
pedantic = "warn"
missing_errors_doc = "allow"
```

PASS. The group gets a lower priority than the single lints:

<!-- rust-manifest -->
```toml
[package]
name = "ledger"
version = "0.1.0"
edition = "2024"
rust-version = "1.85"

[dependencies]
anyhow = { version = "1", optional = true }
tokio = { version = "1", default-features = false, features = ["rt"] }

[features]
report = ["dep:anyhow"]

[lints.rust]
unsafe_code = "forbid"
unexpected_cfgs = { level = "warn", check-cfg = ['cfg(loom)'] }

[lints.clippy]
pedantic = { level = "warn", priority = -1 }
missing_errors_doc = "allow"

[lints.rustdoc]
broken_intra_doc_links = "deny"

[lints.cargo]
unused_dependencies = "warn" # the default level, shown for the table name
```

- `unexpected_cfgs`: since 1.80 Cargo checks every `cfg` name and value. `#[cfg(feature = "jsno")]` compiles the item out and warns ``unexpected `cfg` condition value: `jsno` ``. A custom name such as `cfg(loom)` warns until `check-cfg` (above) or a build script line `cargo::rustc-check-cfg=cfg(loom)` declares it.
- `cargo::unused_dependencies` warns by default on 1.100 (``warning: unused dependency `helper` ``). It checks `[dependencies]` and `[build-dependencies]` of the selected packages, and never `[dev-dependencies]`.
- Cargo's own lints need `rust-version` 1.79 or newer, or no `rust-version` at all. The Cargo Book lists "Minimal package.rust-version: 1.79.0" for each. On 1.100.1 a package with `rust-version = "1.75"` got neither the unused dependency warning nor the missing `[lints]` one, so there a quiet build says nothing about either.

Source: [The Manifest Format](https://doc.rust-lang.org/stable/cargo/reference/manifest.html), [Lints](https://doc.rust-lang.org/stable/cargo/reference/lints.html), [Cargo Specifics - Checking Conditional Configurations](https://doc.rust-lang.org/stable/rustc/check-cfg/cargo-specifics.html), [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html)

## Clippy groups

Clippy 0.1.100 has 832 lints, counted from `clippy-driver +1.100.1 -W help`. The 495 in the first five groups are on by default, and `clippy::all` means those five, not every lint. `-W help` lists that group as `clippy::default`. Both names work in an attribute on 0.1.100.

| Group | Default | Lints | What it is for |
| --- | --- | --- | --- |
| `correctness` | deny | 67 | Code that is "outright wrong or useless". Fix it. |
| `suspicious` | warn | 86 | Code that is most likely wrong. Fix it, or allow it locally with a reason. |
| `complexity` | warn | 145 | Code that can be written more simply |
| `perf` | warn | 38 | Code that can be written to run faster |
| `style` | warn | 159 | Idiom. The most opinionated default group. |
| `pedantic` | allow | 145 | Strict lints. The book: "false positives sometimes are intentional". |
| `restriction` | allow | 135 | Lints that ban a language feature. Some contradict each other. |
| `nursery` | allow | 52 | Lints "which are buggy or need more work" |
| `cargo` | allow | 5 | Lints on `Cargo.toml` |

- `pedantic`: "Instead of enabling the whole group (like Clippy itself does), you may want to cherry-pick lints out of the pedantic group." If you enable it all, "expect to also use `#[allow]` attributes generously".
- `restriction`: "It is not recommended to enable the whole group, but rather cherry-pick lints that are useful for your code base and your use case." Enabling the group, in code or in `[lints]`, fires `clippy::blanket_clippy_restriction_lints` (suspicious, warn).

Source: [Clippy's Lints](https://doc.rust-lang.org/stable/clippy/lints.html), [Usage](https://doc.rust-lang.org/stable/clippy/usage.html), [Clippy Lints](https://clippy.rust-lang.org/stable/index.html)

## The baseline

The baseline is two blocks: a `[lints]` table for `Cargo.toml`, and one key for a `clippy.toml` at the project root.

<!-- rust-lints: baseline -->
```toml
[lints.clippy]
unwrap_used = "warn"
todo = "warn"
unimplemented = "warn"
dbg_macro = "warn"
undocumented_unsafe_blocks = "warn"
allow_attributes = "warn"
allow_attributes_without_reason = "warn"
```

<!-- rust-clippy-config: baseline -->
```toml
allow-unwrap-in-tests = true
```

All seven lints are in `restriction` and are `allow` by default.

| Lint | Catches | A justified exception |
| --- | --- | --- |
| `unwrap_used` | `.unwrap()` and `.unwrap_err()` on `Option` and `Result` | Tests (the `clippy.toml` key), and a case proven infallible under `#[expect(clippy::unwrap_used, reason = "...")]`. The key does not cover `examples/`, so an example uses `expect("...")`. The rule is in [errors-and-panics.md](./errors-and-panics.md#unwrap-and-expect). |
| `todo` | `todo!()` | A stub the user asked to leave, under `#[expect]` with the reason |
| `unimplemented` | `unimplemented!()` | A trait method the type cannot support, with the reason |
| `dbg_macro` | `dbg!(...)` | None in committed code |
| `undocumented_unsafe_blocks` | An `unsafe` block or impl with no `// SAFETY:` comment directly above | None. Write the comment. See [escape-hatches.md](./escape-hatches.md). |
| `allow_attributes` | `#[allow(...)]` where `#[expect(...)]` would do. Inner `#![allow]` is not checked. | A lint that fires only under some `cfg`, where `expect` would be unfulfilled elsewhere |
| `allow_attributes_without_reason` | `#[allow]` or `#[expect]` with no `reason = "..."` | None |

Judgement: the baseline is small on purpose. It is aimed at the ways generated code hides unfinished or unchecked work: a panic in place of error handling, a stub, a debug print, an unexplained `unsafe`, a silenced lint. It sets `warn`, so the CI gate decides what fails. The exceptions column is judgement too.

Use when: a new project, or a project with no `[lints]` table, no `clippy.toml` and no lint attributes at the crate root.
Not when: the project has its own lint policy. Keep it. In both cases propose the baseline and wait for a yes before adding it.

The last two lints follow the MSRV. `#[expect]` needs 1.81, so on a crate with an older `rust-version` Clippy stays quiet about them.

To silence one lint on one item, write `#[expect(lint, reason = "...")]`, or `#[allow]` where `rust-version` is below 1.81. The FAIL and PASS pair is in [escape-hatches.md](./escape-hatches.md#allow-and-expect).

Source: [Clippy Lints](https://clippy.rust-lang.org/stable/index.html), [Clippy's Lints](https://doc.rust-lang.org/stable/clippy/lints.html)

## Optional extras

Propose these one at a time, for a reason. Group and default level are from the stable lint list. The noise column is judgement. Switch one on with a `[lints.clippy]` entry, or `#![warn(clippy::indexing_slicing)]` at the crate root.

| Lint | Group, default | Catches | Noise |
| --- | --- | --- | --- |
| `expect_used` | restriction, allow | Every `.expect()` | High. Bans the form the baseline steers toward. |
| `indexing_slicing` | restriction, allow | `v[i]` and `&v[a..b]` that may panic | High |
| `as_conversions` | restriction, allow | Every `as` cast | High |
| `cast_possible_truncation` | pedantic, allow | Numeric casts that may truncate | Medium |
| `clone_on_ref_ptr` | restriction, allow | `.clone()` on `Rc` or `Arc` (wants `Arc::clone(&x)`) | Low |
| `needless_pass_by_value` | pedantic, allow | By-value arguments the body never consumes | Medium. The fix changes a signature. |
| `redundant_clone` | nursery, allow | A clone of a value that is then dropped | Low, but nursery |
| `missing_errors_doc` | pedantic, allow | Public `Result` function with no `# Errors` | High outside libraries |
| `missing_panics_doc` | pedantic, allow | Public function that may panic with no `# Panics` | Medium |
| `large_futures` | pedantic, allow | A future over 16384 bytes (`future-size-threshold`) | Low |
| `await_holding_lock` | suspicious, warn | A non-async `MutexGuard` held across `.await` | Already on. See [async.md](./async.md). |
| `significant_drop_tightening` | nursery, allow | A lock guard that lives longer than it needs to | Medium, nursery |
| `mem_forget` | restriction, allow | `std::mem::forget` on a type with `Drop` | Low |
| `exit` | restriction, allow | `std::process::exit` outside `main` | Low |
| `print_stdout` | restriction, allow | `println!` and `print!` | Low in a library or a server, wrong for a CLI |
| `missing_safety_doc` | style, warn | Public `unsafe fn` with no `# Safety` | Already on |
| `incompatible_msrv` | suspicious, warn | A std item newer than `rust-version` | Already on. Skips tests unless `check-incompatible-msrv-in-tests` is set. Not complete: on 1.100.1 it flagged a 1.89 method and missed the `assert_matches!` macro (1.96), so still check each new API's version yourself. |

Source: [Clippy Lints](https://clippy.rust-lang.org/stable/index.html), [Lint Configuration](https://doc.rust-lang.org/stable/clippy/lint_configuration.html)

## clippy.toml

`clippy.toml` (or `.clippy.toml`) sets lint parameters. It does not set levels. Clippy looks in the package directory and then in each parent. An unknown key is an error.

```toml
allow-unwrap-in-tests = true   # unwrap_used: off in test functions and #[cfg(test)]
allow-expect-in-tests = true   # expect_used: the same
msrv = "1.85"                  # only if Cargo.toml has no rust-version
```

`msrv` "Defaults to the `rust-version` field in `Cargo.toml`", so most projects should not set it. If both are set and differ, Clippy warns and uses `clippy.toml`.

FAIL. Outside a test the baseline still reports the `unwrap`:

<!-- rust-expect: clippy::unwrap_used -->
```rust
pub fn port(raw: &str) -> u16 {
    raw.parse().unwrap()
}
```

PASS. With `allow-unwrap-in-tests = true`, the same call inside a `#[test]` function is not reported:

```rust
#[test]
fn parses_a_port() {
    let port: u16 = "8080".parse().unwrap();
    assert_eq!(port, 8080);
}
```

The key also covers helper functions in a `#[cfg(test)]` module. Helpers in a `tests/*.rs` file are covered since Clippy 0.1.100, and only when the path starts with `tests/` from the workspace root. In a member crate (`crates/api/tests/x.rs`) they are still reported, and so they are on an older Clippy. Plain `cargo clippy` does not build tests, so lint with `--all-targets`. Cargo did not rerun Clippy after an edit to `clippy.toml` alone: change a source file to see the effect.

Source: [Configuring Clippy](https://doc.rust-lang.org/stable/clippy/configuration.html), [Lint Configuration](https://doc.rust-lang.org/stable/clippy/lint_configuration.html), [rust-clippy pull request 16786](https://github.com/rust-lang/rust-clippy/pull/16786)

## rustfmt

- `cargo fmt --check` exits non-zero and prints a diff if any file would change. `cargo fmt` rewrites.
- Options live in `rustfmt.toml` or `.rustfmt.toml`. Keep the project's file as it is.
- `style_edition` picks the edition of the style guide. `cargo fmt` infers it from `edition` in `Cargo.toml`. Bare `rustfmt` defaults to 2015, so an editor can disagree with `cargo fmt` unless `rustfmt.toml` sets `style_edition = "2024"`.

Judgement: run `cargo fmt --check` before the first edit. If it is clean, keep it clean with `cargo fmt`. If the repository was not formatted, do not run `cargo fmt` over the tree, because the diff would bury the change. Stable rustfmt cannot format a line range (1.100.1 rejects `--file-lines`), so do it in two parts. Run `rustfmt --edition <edition> <file>` only on files you created. In files you edited, `cargo fmt --check` prints each hunk under `Diff in <file>:<line>:`. Apply by hand the hunks that fall on lines you changed, and leave the rest.

Source: [Rustfmt: Style edition](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustfmt-style-edition.html), [Configuring Rustfmt](https://github.com/rust-lang/rustfmt/blob/main/Configurations.md)

## What not to do

Judgement, all five rows.

| Do not | When | Do instead |
| --- | --- | --- |
| Add `#![allow(...)]` at the crate root to get a clean run | The lint fires on code you wrote or changed | Fix the code, or `#[expect]` the one item with a reason |
| Fix every existing warning | The task is unrelated to them | Record the warnings that were there before you started, fix only new ones, and report the rest |
| Add a `[lints]` table, a `clippy.toml` or a `.cargo/config.toml` | The project has none and nobody asked | Propose the baseline and wait |
| Loosen an existing lint level | A project lint blocks your change | Change the code. If the lint is wrong here, say so and let the owner decide. |
| Write `#![deny(warnings)]` in source | You want warnings to fail the build | Deny them where the build is run ([verification.md](./verification.md#denying-warnings)). The `warnings` group is "all lints that are set to issue warnings" in whichever compiler runs, and new releases add warn-by-default lints, so a toolchain update would break the build for everyone who compiles the crate. No official page states this rule. |

Source: [Lint Groups](https://doc.rust-lang.org/stable/rustc/lints/groups.html)

## Checklist

- [ ] `edition`, `rust-version`, `rust-toolchain.toml` and `Cargo.lock` were read first, and none was changed as a side effect
- [ ] Every API and lint attribute used is available at the crate's `rust-version`
- [ ] Each workspace member touched builds alone with `cargo check -p <crate>`, and has `[lints] workspace = true` if the root has `[workspace.lints]`
- [ ] A lint group in `[lints]` has a lower `priority` than the single lints that override it
- [ ] No new crate-root `#![allow]`. Each suppression is `#[expect(..., reason = "...")]` on one item.
- [ ] No lint config was added or loosened without the owner agreeing, and `cargo fmt --check` is no worse than before
