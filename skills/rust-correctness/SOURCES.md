# Sources

Checked on 2026-12-19 and 2026-12-20, and again on 2026-12-29 against Rust 1.101.0 ([record](#review-record-2026-12-29)). When a file changes, update its entry here. Check dates live in this file only. Do not copy rules back into [SKILL.md](./SKILL.md).

## Contents

- Versions
- Trust order
- By file
- How the samples were checked
- Judgement and not verified
- Evidence about agents
- Prior art and what was not taken
- Overlap
- Review record, 2026-12-20
- Review record, 2026-12-29

## Versions

| What | Version checked | How |
| --- | --- | --- |
| `rustc` | 1.101.0 (4fe83d837 2026-12-22) | The pinned toolchain for every sample since 2026-12-29. The samples are compiled on it in CI. It is not installed on the machine the runs were done on. |
| `rustc` for the runs | 1.100.1 (20ddd0171 2026-11-25) | `rustc +1.100.1 --version`, 2026-12-20. The toolchain for every run unless its row names another, and the pin for the samples until 2026-12-29. |
| Rust 1.100.1 release date | 2026-11-27 | The heading "Version 1.100.1 (2026-11-27)" in the [Rust release notes](https://doc.rust-lang.org/stable/releases.html#version-11001-2026-11-27), opened 2026-12-20 |
| Newest stable Rust | 1.101.0, released 2026-12-24 | The [release notes](https://doc.rust-lang.org/stable/releases.html), opened 2026-12-29. Its notes, the Cargo 1.101 changelog and parts of its Clippy source were read. Every sample behaves as marked on it, in [CI on 2026-12-29](https://github.com/LeahyCC/claude-skills/actions/runs/52519746054). The other runs were not repeated on it. |
| Nightly | rustc 1.102.0-nightly (995a63205 2026-12-14), Clippy 0.1.102 | `rustc +nightly --version`, 2026-12-29. Already installed. |
| `cargo` | 1.100.1 (3acc79c0c 2026-11-05) | `cargo +1.100.1 --version` |
| Clippy | 0.1.100 (20ddd01716 2026-11-25) | `cargo +1.100.1 clippy --version` |
| rustfmt | 1.11.0-stable (20ddd01716 2026-11-25) | `cargo +1.100.1 fmt --version` |
| Newest crates on 2026-12-29 | tokio 1.55.1, tokio-util 0.7.20, anyhow 1.0.105, thiserror 2.0.27 | `cargo update` in a scratch copy of the checker project. Every sample behaves as marked on them too. The pinned versions below did not change. |
| `anyhow` | 1.0.105 | `reviews/rust-correctness/checks/project/Cargo.lock` |
| `thiserror` | 2.0.21 | The same `Cargo.lock` |
| `tokio` | 1.54.2 | The same `Cargo.lock`. `Cargo.toml` turns on the `full` feature. |
| `tokio-util` | 0.7.20 | The same `Cargo.lock` |
| Node.js | 26.12.1 | `node --version`. It runs the two checkers. |
| rustup | 1.29.4 (373310ae7 2026-12-15) | `rustup --version`. The automatic toolchain download described in verification.md was observed on this version. |
| serde | 1.0.230 | The lockfile of the scratch crate used for the derive run in names-and-paths.md. It is not in the checker project. |
| Older toolchain | rustc 1.98.1 (48a229cea 2026-09-01), cargo 1.98.1 (797e8a9bc 2026-08-05) | `rustc +1.98.1 --version`. Used to compare: an unknown type is E0425 there too (names-and-paths.md), `!` as a type is E0658 before 1.100 (errors-and-panics.md), Cargo 1.98.1 rejects an inherited `default-features = false` override (edition-2024.md), a `rust-toolchain.toml` with `channel = "1.98.1"` switches `cargo --version` (toolchain-and-lints.md), and `--no-capture` is accepted there (testing.md). |
| Stable toolchain with `rust-docs` | rustc 1.100.0 (0ef1bc386 2026-11-09) | `rustc +stable --version`. The 1.100.1 install has no `rust-docs` component. std and Reference pages were also read from the `rust-docs` copy of this toolchain, and `rustup doc --path` was run on it. |
| Host | x86_64-pc-windows-msvc, Windows 11, Git Bash | `rustc +1.100.1 -vV` (the `host:` line), 2026-12-20 |

## Trust order

1. The Reference and the std docs, for facts about the language and the library. No official Rust document calls itself a formal specification.
2. The Cargo, rustc, rustdoc and Clippy books, the Edition Guide, the error index and the release notes, for facts about tools and versions.
3. The Book, Rust by Example and the Rustonomicon, for explanation.
4. The API Guidelines and the Clippy lint groups, for advice.
5. A library's own docs, for that library (Tokio, thiserror, anyhow).
6. Microsoft's Pragmatic Rust Guidelines, as labelled advice.

Other skills, blog posts and model memory are never authority.

## By file

Each bullet is one page that was opened, with the claims that rest on it. Files are in the order of the "Where to read" table in SKILL.md.

Cross-check, 2026-12-20, after the review fixes: a script took every URL on a `Source:` line in the eleven resource files and looked for it under that file's heading below. All 266 were found (counted per file, so a page that two files cite counts twice). Before the fixes to this file 12 were missing: the moved Clippy lint list in six files, and the pages added during the review.

### verification.md

[verification.md](./resources/verification.md)

- [cargo check, The Cargo Book](https://doc.rust-lang.org/stable/cargo/commands/cargo-check.html): `cargo check` skips code generation and is faster than `cargo build`; some errors only appear in a full build; default targets are the library and binaries; `--all-targets` equals `--lib --bins --tests --benches --examples`; `--locked` stops with an error when the lockfile is missing or would change; the `--message-format` values (`human`, `short`, `json`).
- [cargo test, The Cargo Book](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html): default targets of `cargo test` (unit, integration, doc tests, examples built); the `--all-targets` list has no doc tests; `--doc`; with no feature flag the `default` feature is on; `--all-features`; exit status 0 or 101.
- [cargo clippy](https://doc.rust-lang.org/stable/cargo/commands/cargo-clippy.html), [cargo fmt](https://doc.rust-lang.org/stable/cargo/commands/cargo-fmt.html) and [cargo miri](https://doc.rust-lang.org/stable/cargo/commands/cargo-miri.html), The Cargo Book: all three are optional components distributed with the Rust toolchain; `cargo miri` is nightly only.
- [cargo clean, The Cargo Book](https://doc.rust-lang.org/stable/cargo/commands/cargo-clean.html): with no options it deletes the whole target directory.
- [cargo metadata, The Cargo Book](https://doc.rust-lang.org/stable/cargo/commands/cargo-metadata.html): pass `--format-version`; the field names of the output (`packages`, `rust_version`, `resolve`, `workspace_root` and the rest).
- [Features, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/features.html): mutually exclusive features exist (rare), the Book advises a `compile_error!` for them, so `--all-features` can break such a crate.
- [Configuration, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/config.html): `[alias]`; `build.warnings` (`warn`, `allow`, `deny`, env `CARGO_BUILD_WARNINGS`, local packages only, "Respected as of 1.97"); `build.rustflags` has four mutually exclusive sources with `RUSTFLAGS` ahead of the config value; without `--target` the flags go to every compiler call, including build scripts and proc macros.
- [External Tools, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/external-tools.html): JSON goes to stdout, one object per line; the `reason` values; the `compiler-message` structure; `build-finished` with `success`; only parse lines that start with `{`.
- [JSON Output, The rustc book](https://doc.rust-lang.org/stable/rustc/json.html): the diagnostic fields `message`, `code.code`, `level`, `spans[]` (with `file_name`, `line_start`, `column_start`, `is_primary`, `label`, `suggested_replacement`, `suggestion_applicability`), `children`, `rendered`.
- [Command-line Arguments, The rustc book](https://doc.rust-lang.org/stable/rustc/command-line-arguments.html): `--explain` prints the long explanation of an error code.
- [Rust Version, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html): what `rust-version` does; Clippy's `incompatible_msrv` uses it.
- [FAQ, The Cargo Book](https://doc.rust-lang.org/stable/cargo/faq.html): building one crate and then the workspace can change a dependency's feature set and rebuild it.
- [Profiles, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/profiles.html): `--release` uses the release profile (optimised, separate from dev).
- [Usage, Clippy Documentation](https://doc.rust-lang.org/stable/clippy/usage.html): since Cargo 1.97 the recommended way to deny warnings is `build.warnings` (`CARGO_BUILD_WARNINGS=deny cargo clippy`); `cargo clippy -- -Dwarnings` is the form for older Cargo and "will invalidate build caches and is therefore not recommended". Read again on 2026-12-20 from the `rust-docs` copy of the stable 1.100.0 toolchain. This is the basis for the one gate form in the file.
- [Continuous Integration, Clippy Documentation](https://doc.rust-lang.org/stable/clippy/continuous_integration/index.html): use the Clippy of the toolchain the crate is built with (the basis for "local Clippy newer than CI").
- [Rustdoc-specific lints, The rustdoc book](https://doc.rust-lang.org/stable/rustdoc/lints.html): rustdoc lints such as `broken_intra_doc_links` only run under rustdoc.
- [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html): the `build.warnings` config was stabilised in Cargo 1.97.0.
- [Overrides, The rustup book](https://rust-lang.github.io/rustup/overrides.html): `rust-toolchain.toml` selects the toolchain; a `+toolchain` argument has higher priority. The page does not say what happens when the named toolchain is not installed.
- [Environment variables, The rustup book](https://rust-lang.github.io/rustup/environment-variables.html), opened 2026-12-20: `RUSTUP_AUTO_INSTALL` "(default: 1)", "When set to `1`, installs the active toolchain when it is absent", "Set this value to `0` to disable automatic installation". The page does not name `rust-toolchain.toml` or `+toolchain`. That those two trigger the install is a run, in [validation.md](../../reviews/rust-correctness/validation.md).
- [todo, std docs](https://doc.rust-lang.org/stable/std/macro.todo.html): `todo!` marks unfinished code and lets it pass type analysis.
- [Miri README](https://github.com/rust-lang/miri) (read as the raw `README.md`): nightly, `cargo miri test`, a clean run does not prove soundness, it only checks the executions the tests perform.
- [cargo-semver-checks README](https://github.com/obi1kenobi/cargo-semver-checks): the baseline is the previous version on crates.io by default; `--baseline-rev`.
- [cargo-deny README](https://github.com/EmbarkStudios/cargo-deny) and its [init page](https://embarkstudios.github.io/cargo-deny/cli/init.html): `cargo deny check`; the config file is `deny.toml`.
- [cargo-audit README](https://github.com/rustsec/rustsec/tree/main/cargo-audit) (read as the raw `README.md`): audits `Cargo.lock` against the RustSec database; generates a `Cargo.lock` if one is missing.
- cargo-nextest, [Running tests](https://nexte.st/docs/running/) and [Repository configuration](https://nexte.st/docs/configuration/): doc tests are not supported, run `cargo test --doc` separately; the config lives in `.config/nextest.toml`.
- [Rust-SWE-bench paper](https://arxiv.org/html/2602.22764v1): 500 tasks, 34 repositories; 43.7% of compile errors from repository-wide code organisation; 32.6% from type and trait rules; disabling reproduction "causes a 42% drop" in the resolution rate of OpenHands with Claude Sonnet 3.7.
- [RustEvo2 paper](https://arxiv.org/html/2503.16922v1): 588 API changes; for APIs after the cutoff, five models average 34.9% with no API information, 48.4% with RAG, 57.7% with the information supplied.
- [CRUST-Bench paper](https://arxiv.org/html/2504.15254v3): 100 C repositories; the best models pass 13 to 22% in one shot and 32 to 48% with a repair loop; models leave placeholders ("implemented similarly"); "generally fails to recover from unresolved function and import errors during self-repair".

No probe file. The file's two samples are compiled by the checker, and its other claims are runs listed in [validation.md](../../reviews/rust-correctness/validation.md).

### names-and-paths.md

[names-and-paths.md](./resources/names-and-paths.md)

- [Rust-SWE-bench paper](https://arxiv.org/html/2602.22764v1): 500 tasks from 34 repositories; 43.7% of compile errors from "failure to comprehend repository-wide code organization ... naming, scoping, and path resolution" and 32.6% from the type and trait system (section 4.4.2); Table 4 rates E0599 18.06%, E0433 16.21%, E0432 12.08%, E0425 8.54%, E0308 6.81%, E0277 6.50%; the models were Claude 3.7 Sonnet, GPT-4o (2024-11-20), o4-mini (2025-04-16) and Qwen3; errors were counted "during their resolution process", not in the final patch. Only the first 100,000 characters of the page were read. The paper does not define the denominator of the Table 4 rates.
- [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), with the pages for [E0412](https://doc.rust-lang.org/stable/error_codes/E0412.html), [E0599](https://doc.rust-lang.org/stable/error_codes/E0599.html), [E0038](https://doc.rust-lang.org/stable/error_codes/E0038.html) and [E0283](https://doc.rust-lang.org/stable/error_codes/E0283.html), and `rustc +1.100.1 --explain` for E0412, E0405, E0425, E0433, E0432: the meaning of each code in the table; E0412 "this error code is no longer emitted by the compiler".
- [Dependency Resolution, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/resolver.html): resolver 3 is the edition 2024 default, needs Rust 1.84, and changes `resolver.incompatible-rust-versions` to `fallback`; types from two versions of one crate are different types; `cargo tree -d` finds duplicates.
- [Rust Version, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html): `cargo add` selects the latest version compatible with `rust-version` and tells the user when that is not the latest.
- [cargo add](https://doc.rust-lang.org/stable/cargo/commands/cargo-add.html): `--features`, `--no-default-features`, `--dev`, `--build`, `--dry-run`, `crate@version`. The page itself does not describe the `rust-version` selection. It also says nothing about `[workspace.dependencies]`, so the file gives the manual `name.workspace = true` step and makes no claim about what `cargo add` does there.
- [cargo info](https://doc.rust-lang.org/stable/cargo/commands/cargo-info.html): shows package information; "If no version is specified, the appropriate version will be selected based on the Minimum Supported Rust Version". The page does not say which release added the command.
- [Configuration, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/config.html), read 2026-12-29: `registry.global-min-publish-age`, "Respected as of 1.100+". What `cargo add` prints under it, and the `help:` that offers to switch it off, are runs.
- [cargo tree](https://doc.rust-lang.org/stable/cargo/commands/cargo-tree.html): `-i`, `-d`, `-e features`, the `cargo tree -e features -i <crate>` example.
- [cargo metadata](https://doc.rust-lang.org/stable/cargo/commands/cargo-metadata.html): `manifest_path` is the absolute path to each package's manifest; `--format-version 1` is recommended.
- [cargo doc](https://doc.rust-lang.org/stable/cargo/commands/cargo-doc.html): output goes to `target/doc`; `--no-deps`; `-p`.
- [Cargo Home](https://doc.rust-lang.org/stable/cargo/guide/cargo-home.html): crates are unpacked into `registry/src` under `$HOME/.cargo`, or `CARGO_HOME`.
- [Features, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/features.html): features gate code with `#[cfg(feature = "...")]`; Cargo uses the union of the features enabled on a dependency; the three `cargo tree` inspection commands.
- [Modules, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/modules.html): `mod foo;` loads `foo.rs` or `foo/mod.rs`; "It is not allowed to have both".
- [Paths, The Rust Reference](https://doc.rust-lang.org/stable/reference/paths.html): the `crate`, `self`, `super` rows of the path table; `super` may repeat.
- [Visibility and privacy, The Rust Reference](https://doc.rust-lang.org/stable/reference/visibility-and-privacy.html): everything is private by default; `pub(crate)`, `pub(super)`; `pub use` re-exports.
- [Macros By Example, The Rust Reference](https://doc.rust-lang.org/stable/reference/macros-by-example.html): textual scope starts after the definition; `#[macro_export]` makes the macro available at the crate root for path lookup.
- [Packages and Crates, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch07-01-packages-and-crates.html): a package with `src/main.rs` and `src/lib.rs` has two crates.
- [Separating Modules into Different Files, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch07-05-separating-modules-into-different-files.html): a `mod` declaration is needed once; "`mod` is not an include operation"; `foo/mod.rs` is the older style and still supported.
- [docs.rs llms.txt](https://docs.rs/llms.txt) (the library host's own documentation): the HTML root is `https://docs.rs/{name}/{version}/{lib_name}/` with `-` replaced by `_`; `all.html` lists every item; rustdoc JSON is at `https://docs.rs/crate/{name}/{version}/json`, zstd by default, `/json.gz` for gzip. It also asks scripted clients to send a `User-Agent` with contact details, and says releases built before 2025-05-23 may return 404 for JSON.
- docs.rs pages for tokio 1.54.2: the [crate root](https://docs.rs/tokio/1.54.2/tokio/), the [`time` module](https://docs.rs/tokio/1.54.2/tokio/time/index.html), [`all.html`](https://docs.rs/tokio/1.54.2/tokio/all.html), the [rustdoc JSON](https://docs.rs/crate/tokio/1.54.2/json) and the [feature list](https://docs.rs/crate/tokio/1.54.2/features): the URL pattern returns HTTP 200; the `time` module page carries "Available on crate feature time only".
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): `cargo info` added in 1.82.0; "Stabilize MSRV-aware version requirement selection in cargo add" in 1.79.0; resolver v3 stabilised in 1.84.0; `LazyLock` 1.80.0; `Option::is_some_and` 1.70.0; `Vec::extract_if` 1.87.0; `HashMap::get_disjoint_mut` 1.86.0; `assert_matches!` 1.96.0.
- std docs: `std::sync::LazyLock` (1.80.0), `std::sync::OnceLock` (1.70.0), `std::cell::OnceCell` (1.70.0), `Option::is_some_and` (1.70.0), `Vec::extract_if` (1.87.0), `HashMap::get_disjoint_mut` (1.86.0), `std::fs::exists` (1.81.0), `Path::try_exists` (1.63.0), `std::assert_matches` (1.96.0). Read from the `rust-docs` copy shipped with the stable 1.100.0 toolchain (`rustup doc --path`), which is the same content as the [std docs online](https://doc.rust-lang.org/stable/std/). The [1.100.1 std index](https://doc.rust-lang.org/1.100.1/std/index.html) and its [LazyLock page](https://doc.rust-lang.org/1.100.1/std/sync/struct.LazyLock.html) were checked for HTTP 200 only.
- [LazyLock](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html), [Option](https://doc.rust-lang.org/stable/std/option/enum.Option.html) and [Vec](https://doc.rust-lang.org/stable/std/vec/struct.Vec.html), std docs: linked from the file. The items are the ones in the bullet above, read from the local copy.

Probe: [probes/names-and-paths.md](../../reviews/rust-correctness/probes/names-and-paths.md), 23 blocks. It compiles the error code for each kind of missing name (unknown type, undeclared type, missing trait import, macro used before its definition, private module, bare sibling import), the `self::` and `super::super::` path rows, every row of the std table of invented and outdated paths, and every replacement in its Write column. Added after review: calls to `tokio::time` with the wrong argument type, count and order (E0308, E0061, E0277) and the same calls as tokio 1.54.2 has them.

### traits-and-types.md

[traits-and-types.md](./resources/traits-and-types.md)

- [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), with the pages for [E0038](https://doc.rust-lang.org/stable/error_codes/E0038.html) and [E0283](https://doc.rust-lang.org/stable/error_codes/E0283.html): the meaning of each code in the table; E0038 uses the words "dyn compatible".
- [Error code E0004](https://doc.rust-lang.org/stable/error_codes/E0004.html), read 2026-12-20 from the local copy: "the compiler cannot guarantee a matching pattern for one or more possible inputs to a match expression".
- [Type system attributes, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/type_system.html), read 2026-12-20 from the local copy: "Cannot match on a non-exhaustive enum without including a wildcard arm", for an enum from an upstream crate.
- [Clippy lints](https://clippy.rust-lang.org/stable/index.html): `wildcard_enum_match_arm` is restriction, allow. The group was read from `clippy-driver +1.100.1 -W help`.
- [Traits, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/traits.html): the dyn compatibility rules (no `Sized` supertrait, no generic methods, no `Self` outside the receiver, no `async fn`, no return-position `impl Trait`, `where Self: Sized` makes a method non-dispatchable); the note "This concept was formerly known as object safety", which gives no version.
- [Type coercions, The Rust Reference](https://doc.rust-lang.org/stable/reference/type-coercions.html): the coercion sites (typed `let`, arguments, struct fields, function results); `&T` to `&U` when `T: Deref<Target = U>`; non-capturing closures coerce to `fn` pointers; `dyn T` to `dyn U` when `U` is a supertrait of `T`.
- [Impl trait types, The Rust Reference](https://doc.rust-lang.org/stable/reference/types/impl-trait.html): argument-position `impl Trait` is an anonymous generic parameter, and changing between it and `<T>` can break callers; "Each possible return value from the function must resolve to the same concrete type"; not allowed in `let`, fields or type aliases; a returned `impl Trait` captures all in-scope generic parameters, and before edition 2024 some lifetimes were not captured.
- [Closure types, The Rust Reference](https://doc.rust-lang.org/stable/reference/types/closure.html): each closure has a unique, anonymous type.
- [Implementations, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/implementations.html): the orphan rule (the trait or one of the types must be local, no uncovered type parameter before the first local type).
- [Derive, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/derive.html): `derive(PartialEq, Clone)` on `Foo<T>` emits `impl<T: PartialEq> PartialEq for Foo<T>` and `impl<T: Clone> Clone for Foo<T>`.
- [std::clone::Clone](https://doc.rust-lang.org/stable/std/clone/trait.Clone.html): derivable "if all fields are Clone"; "For a generic struct, #[derive] implements Clone conditionally by adding bound Clone on generic parameters".
- [std::fmt::Debug](https://doc.rust-lang.org/stable/std/fmt/trait.Debug.html), [std::default::Default](https://doc.rust-lang.org/stable/std/default/trait.Default.html) and [std::cmp::Eq](https://doc.rust-lang.org/stable/std/cmp/trait.Eq.html): derivable when all fields implement the trait; the `Eq` derive "requires all fields are Eq".
- [Derivable Traits, The Rust Programming Language](https://doc.rust-lang.org/stable/book/appendix-03-derivable-traits.html): the `Clone`, `Hash` and `Default` derives need every field to implement the trait; floats are not `Eq`.
- [std::string::String](https://doc.rust-lang.org/stable/std/string/struct.String.html): `String: Deref<Target = str>`; functions should take `&str`; deref coercion does not happen for a generic `A: TraitExample` argument.
- [std::option::Option](https://doc.rust-lang.org/stable/std/option/enum.Option.html): `as_deref` converts `&Option<T>` to `Option<&T::Target>` (since 1.40.0); `as_ref`.
- [std::iter::Iterator](https://doc.rust-lang.org/stable/std/iter/trait.Iterator.html): `collect` can need a type annotation or a turbofish.
- [std::convert](https://doc.rust-lang.org/stable/std/convert/index.html): when to implement `AsRef`, `From`, `TryFrom`; prefer implementing `From` and `TryFrom` over `Into` and `TryInto`.
- [std::convert::From](https://doc.rust-lang.org/stable/std/convert/trait.From.html), [std::convert::TryFrom](https://doc.rust-lang.org/stable/std/convert/trait.TryFrom.html) and [std::convert::AsRef](https://doc.rust-lang.org/stable/std/convert/trait.AsRef.html): `?` converts errors with `From::from`; `TryFrom` is for conversions that may fail, such as `i64` to `i32`; `AsRef` is a cheap reference-to-reference conversion.
- [std::borrow::Borrow](https://doc.rust-lang.org/stable/std/borrow/trait.Borrow.html): `Eq`, `Ord` and `Hash` must agree between the borrowed and owned forms; `HashMap::get` takes `&Q` where `K: Borrow<Q>`.
- [std::str::FromStr](https://doc.rust-lang.org/stable/std/str/trait.FromStr.html): used through `str::parse`.
- [std::marker::Send](https://doc.rust-lang.org/stable/std/marker/trait.Send.html), [std::marker::Sync](https://doc.rust-lang.org/stable/std/marker/trait.Sync.html) and [std::sync::Arc](https://doc.rust-lang.org/stable/std/sync/struct.Arc.html): `Rc` is not `Send` because its count is not atomic; `T` is `Sync` if and only if `&T` is `Send`; `Arc<T>` is `Send` and `Sync` only when `T` is both; `Arc` "doesn't add thread safety to its data"; mutate through `Mutex`, `RwLock` or an atomic; `Rc` has lower overhead on one thread.
- [Using Trait Objects to Abstract over Shared Behavior, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch18-02-trait-objects.html): generics are monomorphized (static dispatch); trait objects use dynamic dispatch with a run-time cost and no inlining; trait objects allow mixed types in one collection.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): "Stabilize upcasting trait objects to supertraits" in 1.86.0; `io::Error::other` is in the std docs as 1.74.0.
- [Rust API Guidelines checklist](https://rust-lang.github.io/api-guidelines/checklist.html): C-COMMON-TRAITS (Copy, Clone, Eq, PartialEq, Ord, PartialOrd, Hash, Debug, Display, Default), C-DEBUG, C-CONV-TRAITS (From, AsRef, AsMut). C-OBJECT still says "object-safe"; the file no longer cites it.
- [Pragmatic Rust Guidelines, Microsoft, Libraries / UX](https://microsoft.github.io/rust-guidelines/guidelines/libs/ux/index.html): item M-DI-HIERARCHY, "Prefer types over generics, generics over dyn traits". Its text is scoped to "async dependencies" of library service types. Also opened: the index page and the Universal page (no matching item there).

The std and Reference pages were read partly online and partly from the `rust-docs` copy shipped with the stable 1.100.0 toolchain, which is the same content.

Probe: [probes/traits-and-types.md](../../reviews/rust-correctness/probes/traits-and-types.md), 45 blocks. Added after review: the unsized `[u8]` and `dyn Trait` parameters (E0277) with their fix, and E0004 on a local enum and on `std::io::ErrorKind`. It compiles the error codes the file names with no sample of their own (E0046, E0053, E0407, E0210, E0107, E0562, E0271), the dyn compatibility cases (E0038), missing operator and derive bounds (E0369, E0599, E0308), the E0282 and E0283 split for inference, `?` with `From`, deref coercion and `as_ref`, closure types and the `Box<dyn Fn>` fix, trait object upcasting, the thread messages for `Rc`, `RefCell` and `Cell` with their fixes, and every row of the Conversions table.

### ownership-and-lifetimes.md

[ownership-and-lifetimes.md](./resources/ownership-and-lifetimes.md)

- [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), with the page for each code ([E0382](https://doc.rust-lang.org/stable/error_codes/E0382.html), [E0499](https://doc.rust-lang.org/stable/error_codes/E0499.html), [E0502](https://doc.rust-lang.org/stable/error_codes/E0502.html), [E0505](https://doc.rust-lang.org/stable/error_codes/E0505.html), [E0506](https://doc.rust-lang.org/stable/error_codes/E0506.html), [E0507](https://doc.rust-lang.org/stable/error_codes/E0507.html), [E0515](https://doc.rust-lang.org/stable/error_codes/E0515.html), [E0597](https://doc.rust-lang.org/stable/error_codes/E0597.html), [E0716](https://doc.rust-lang.org/stable/error_codes/E0716.html), [E0106](https://doc.rust-lang.org/stable/error_codes/E0106.html), [E0521](https://doc.rust-lang.org/stable/error_codes/E0521.html), [E0373](https://doc.rust-lang.org/stable/error_codes/E0373.html), [E0596](https://doc.rust-lang.org/stable/error_codes/E0596.html)): the meaning of each code in the lookup table; the fixes the pages list (borrow, clone, `Copy`, `Rc<RefCell>` for E0382; release the borrow or `Copy` for E0505; a scoped block for E0506; `mem::replace` for E0507; return owned for E0515; a `let` binding for E0716; the elision rules for E0106; `move` for E0373; `let mut` for E0596); "the error index lists `clone` as one valid fix for E0382".
- [References and Borrowing, the Book](https://doc.rust-lang.org/stable/book/ch04-02-references-and-borrowing.html): one mutable reference or any number of immutable references at a time (the "protects" column for E0499 and E0502).
- [Lifetime elision, the Reference](https://doc.rust-lang.org/stable/reference/lifetime-elision.html): the three elision rules.
- [Validating References with Lifetimes, the Book](https://doc.rust-lang.org/stable/book/ch10-03-lifetime-syntax.html): a `'static` suggestion usually means a dangling reference or a lifetime mismatch, and the fix is to solve that.
- [Static, Rust by Example](https://doc.rust-lang.org/stable/rust-by-example/scope/lifetime/static_lifetime.html): `T: 'static` means the type holds no non-static references, owned data passes the bound, `&'static T` is a different thing, `Box::leak` makes a `'static` reference.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): `get_disjoint_mut` on slices and `HashMap` 1.86, `thread::scope` 1.63, `OnceLock` 1.70, `LazyLock` 1.80.
- [Clippy lints](https://clippy.rust-lang.org/stable/index.html): `ptr_arg` style warn, `clone_on_copy` complexity warn, `needless_pass_by_value` pedantic allow, `redundant_clone` nursery allow (and that its analysis is conservative), `clone_on_ref_ptr` restriction allow.
- [std::mem::take](https://doc.rust-lang.org/stable/std/mem/fn.take.html) and [std::mem::replace](https://doc.rust-lang.org/stable/std/mem/fn.replace.html): `take` leaves the default value, `replace` leaves a value you pass.
- [Option](https://doc.rust-lang.org/stable/std/option/enum.Option.html) (for `Option::take`): `take` leaves `None`.
- [HashMap](https://doc.rust-lang.org/stable/std/collections/struct.HashMap.html): the [entry API](https://doc.rust-lang.org/stable/std/collections/struct.HashMap.html#method.entry); `get_disjoint_mut` is stable since 1.86.
- [slice](https://doc.rust-lang.org/stable/std/primitive.slice.html): `split_at_mut`; [`get_disjoint_mut`](https://doc.rust-lang.org/stable/std/primitive.slice.html#method.get_disjoint_mut) since 1.86, returns `Err` on overlapping or out-of-bounds indices.
- [std::thread::scope](https://doc.rust-lang.org/stable/std/thread/fn.scope.html) and [std::thread::spawn](https://doc.rust-lang.org/stable/std/thread/fn.spawn.html): scoped threads may borrow non-`'static` data because the scope joins them; `spawn` requires `'static`.
- [std::cell](https://doc.rust-lang.org/stable/std/cell/index.html) and [RefCell](https://doc.rust-lang.org/stable/std/cell/struct.RefCell.html): `Cell` moves values in and out, `RefCell` checks borrows at run time and panics, neither is `Sync`, interior mutability is "something of a last resort".
- [std::rc](https://doc.rust-lang.org/stable/std/rc/index.html): `Rc` is not `Send`, cycles are never freed and `Weak` breaks them, `Rc::clone(&x)` is the idiomatic form.
- [std::sync::Arc](https://doc.rust-lang.org/stable/std/sync/struct.Arc.html): atomic counting costs more than `Rc`.
- [std::sync::Mutex](https://doc.rust-lang.org/stable/std/sync/struct.Mutex.html) and [PoisonError](https://doc.rust-lang.org/stable/std/sync/struct.PoisonError.html): poisoning, what `lock()` returns, `into_inner`, locking twice on one thread may deadlock or panic.
- [std::sync::RwLock](https://doc.rust-lang.org/stable/std/sync/struct.RwLock.html): many readers or one writer, the priority policy depends on the operating system.
- [std::sync::atomic](https://doc.rust-lang.org/stable/std/sync/atomic/index.html): atomic integer, bool and pointer types.
- [std::sync::OnceLock](https://doc.rust-lang.org/stable/std/sync/struct.OnceLock.html) and [LazyLock](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html): set once; `LazyLock` is poisoned if its closure panics.
- [std::sync::mpsc](https://doc.rust-lang.org/stable/std/sync/mpsc/index.html): one receiver, `send` returns `Err` once the other half is dropped.
- [std::sync](https://doc.rust-lang.org/stable/std/sync/index.html) (module) and [std::sync::nonpoison](https://doc.rust-lang.org/stable/std/sync/nonpoison/index.html): `nonpoison` is marked Experimental on the stable docs, so the file does not mention it.

Probe: [probes/ownership-and-lifetimes.md](../../reviews/rust-correctness/probes/ownership-and-lifetimes.md), 33 blocks. Added after review: `lifetime may not live long enough` with its fix and the `'static` wrong fix (E0597), and two fields of one struct borrowed directly, through a `MutexGuard` (E0499), through a `&mut self` method (E0499) and through one reborrow of the guard. It compiles the lookup table rows that have no sample in the file (E0506, E0596, E0594, E0716) with their message text and fixes, the message text quoted in every other row, the other E0382 fixes and fix patterns (`as_ref`, `as_deref`, `mem::replace`, disjoint fields, `HashMap::get_disjoint_mut`), elision rule 3 and `T: 'static`, the five Clippy lints of the signature table, and every tool in the sharing table with the `Send` and `Sync` errors (E0277).

### errors-and-panics.md

[errors-and-panics.md](./resources/errors-and-panics.md)

- [std::error](https://doc.rust-lang.org/stable/std/error/index.html) (module): panics "are most commonly used to represent bugs that have been detected in your program", `Result` is for "anticipated runtime failure modes", `expect` "is generally preferred since its `msg` field allows you to convey your intent and assumptions", the "expect as precondition" style and the "should" hint.
- [Option::expect](https://doc.rust-lang.org/stable/std/option/enum.Option.html#method.expect): "Recommended Message Style": describe "the reason you expect the `Option` should be `Some`".
- [To panic! or Not to panic!, the Book](https://doc.rust-lang.org/stable/book/ch09-03-to-panic-or-not-to-panic.html): `Result` "is a good default choice"; `unwrap` and `expect` are appropriate in examples, prototypes and tests (the section "Examples, Prototype Code, and Tests", read again on 2026-12-20); `expect` with a reason when you know more than the compiler; panic on a broken contract and document it.
- [std::panic::catch_unwind](https://doc.rust-lang.org/stable/std/panic/fn.catch_unwind.html): "not recommended to use this function for a general try/catch mechanism"; it only catches unwinding panics.
- [Profiles, the Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/profiles.html): `panic = "abort"` ends the process on a panic.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): `core::error` 1.81, abort on uncaught panic in `extern "C"` 1.81, `#[expect]` 1.81, `extern "C-unwind"` 1.71, `let else` 1.65, `Option::is_some_and` 1.70, `Option::is_none_or` 1.82, the never type and "`Infallible` is now a type alias to `!`" 1.100.
- [Lint Configuration, Clippy book](https://doc.rust-lang.org/stable/clippy/lint_configuration.html): `allow-unwrap-in-tests` exists and defaults to false.
- [Operator expressions, the Reference](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html): `?` on `Err(e)` returns `Err(From::from(e))`, on `None` returns `None`; integer division by zero panics. Read again on 2026-12-29: `/` and `%` with the smallest signed value and `-1` panic "even when -C overflow-checks is disabled".
- [Error code E0277](https://doc.rust-lang.org/stable/error_codes/E0277.html): a trait bound is not met (here `From`).
- [std::error::Error](https://doc.rust-lang.org/stable/std/error/trait.Error.html) (trait): `source()` and its signature.
- [std::process::Termination](https://doc.rust-lang.org/stable/std/process/trait.Termination.html) and [Crates and source files, the Reference](https://doc.rust-lang.org/stable/reference/crates-and-source-files.html): `main` may return `Result<T, E>` where `E: Debug`; failure maps to a failure exit code.
- [How to Write Tests, the Book](https://doc.rust-lang.org/stable/book/ch11-01-writing-tests.html): tests may return `Result<T, E>` and use `?`.
- [Rust API Guidelines: Interoperability](https://rust-lang.github.io/api-guidelines/interoperability.html) (C-GOOD-ERR): implement `std::error::Error`, `Send` and `Sync`, never `()`, the `Display` message "should be lowercase without trailing punctuation, and typically concise".
- [Rust API Guidelines: Documentation](https://rust-lang.github.io/api-guidelines/documentation.html) (C-FAILURE): the `# Errors` and `# Panics` sections.
- [thiserror 2.0.21](https://docs.rs/thiserror/2.0.21/thiserror/) (the library's own docs): what `#[error("...")]`, `#[from]`, `#[source]` and `#[error(transparent)]` generate; "Thiserror deliberately does not appear in your public API".
- [anyhow 1.0.105](https://docs.rs/anyhow/1.0.105/anyhow/) (the library's own docs), with [Error](https://docs.rs/anyhow/1.0.105/anyhow/struct.Error.html), [Context](https://docs.rs/anyhow/1.0.105/anyhow/trait.Context.html), [bail](https://docs.rs/anyhow/1.0.105/anyhow/macro.bail.html) and [ensure](https://docs.rs/anyhow/1.0.105/anyhow/macro.ensure.html): `?` takes any `std::error::Error`; `context` and lazy `with_context`; `bail!` and `ensure!`; the `Debug` form with "Caused by:" is what `main` prints.
- [anyhow README at tag 1.0.105](https://github.com/dtolnay/anyhow/blob/1.0.105/README.md) (read as the [raw file](https://raw.githubusercontent.com/dtolnay/anyhow/1.0.105/README.md)): the "Comparison to thiserror" quote.
- [Type system attributes, the Reference](https://doc.rust-lang.org/stable/reference/attributes/type_system.html): outside the defining crate a `match` on a `#[non_exhaustive]` enum needs a wildcard arm.
- [Pragmatic Rust Guidelines: Libraries / UX Guidelines, Microsoft](https://microsoft.github.io/rust-guidelines/guidelines/libs/ux/index.html) (found through the [checklist](https://microsoft.github.io/rust-guidelines/guidelines/checklist/index.html)): the M-ERRORS-CANONICAL-STRUCTS quote, and the private `ErrorKind` behind `is_xxx()` methods. Also read and not cited in the file: the Correctness page (M-PANIC-ON-BUG) and the Apps page (M-APP-ERROR).
- [std::convert::Infallible](https://doc.rust-lang.org/stable/std/convert/type.Infallible.html): it is a type alias page now, and the docs prefer `!` "unless targeting older Rust versions".
- [Diagnostic attributes, the Reference](https://doc.rust-lang.org/stable/reference/attributes/diagnostics.html): `#[must_use]` and the `unused_must_use` lint; `let _ =` is the idiom for a purposeful discard.
- [Warn-by-default Lints, the rustc book](https://doc.rust-lang.org/stable/rustc/lints/listing/warn-by-default.html): `unused_must_use` is warn by default.
- [Clippy lints](https://clippy.rust-lang.org/stable/index.html): `unwrap_used`, `indexing_slicing`, `string_slice`, `arithmetic_side_effects`, `let_underscore_must_use`, `map_err_ignore` are restriction, allow; `missing_errors_doc`, `missing_panics_doc` are pedantic, allow.
- [Behavior not considered unsafe, the Reference](https://doc.rust-lang.org/stable/reference/behavior-not-considered-unsafe.html): overflow panics when debug assertions are on, and may wrap otherwise.
- [str](https://doc.rust-lang.org/stable/std/primitive.str.html) and [RefCell](https://doc.rust-lang.org/stable/std/cell/struct.RefCell.html): slicing off a char boundary panics; `borrow_mut` panics when already borrowed, `try_borrow_mut` does not.

Probe: [probes/errors-and-panics.md](../../reviews/rust-correctness/probes/errors-and-panics.md), 17 blocks. Added after review: the five E0277 messages for a `?` that is not about `From` (a function, a closure and an `async` block that do not return `Result` or `Option`, an `Option` in a `Result` function, a `Result` in an `Option` function) and their fixes. It compiles the panic and unwind items (`assert!`, `unreachable!`, `catch_unwind`, `extern "C"`, `extern "C-unwind"`), an `unwrap` in a `#[test]` function staying clean under the baseline `clippy.toml`, every tool in the "Replacing unwrap" table, `?` on `Option` and `Result` with its E0277 and message, `main` and tests returning `Result`, `core::error::Error`, the thiserror attributes, `Result<T, !>` and `Infallible`, the anyhow macros and formats, `clippy::map_err_ignore`, and every method in the "Checked form" column of the panics table.

### escape-hatches.md

[escape-hatches.md](./resources/escape-hatches.md)

- [Operator expressions, The Rust Reference](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html#type-cast-expressions): the whole numeric cast table (same-size no-op, truncation, zero and sign extension, float to int rounds toward zero with NaN to 0 and saturation, int to float closest with ties to even, f32 to f64 lossless, f64 to f32 closest and infinity on overflow), and the enum, bool and char casts. On the same page, [raw borrow operators](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html#raw-borrow-operators): `&raw const` and `&raw mut` must be used when a reference would be unaligned or invalid, with the packed struct example.
- [Diagnostics, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/diagnostics.html): `#[expect(C)]` creates a lint expectation, `unfulfilled_lint_expectations` fires when it is unfulfilled, every lint attribute takes `reason`.
- [Unsafety, The Rust Reference](https://doc.rust-lang.org/stable/reference/unsafety.html): the Reference's list of unsafe operations, including declaring an extern block, applying an unsafe attribute and the target_feature call.
- [Behavior considered undefined, The Rust Reference](https://doc.rust-lang.org/stable/reference/behavior-considered-undefined.html): the quote "unsafe only means that avoiding undefined behavior is on the programmer", "The following list is not exhaustive", data races, dangling or misaligned access, invalid values (bool, uninitialised scalars, references, enum discriminant), the aliasing rules.
- [Unsafe Rust, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch20-01-unsafe-rust.html): the five superpowers, the quote "unsafe doesn't turn off the borrow checker or disable any of Rust's other safety checks", "it is idiomatic to write a comment starting with SAFETY", Miri needs nightly and only catches problems in code that runs.
- [Keyword unsafe, std docs](https://doc.rust-lang.org/stable/std/keyword.unsafe.html): the examples use `/// # Safety` sections and `// SAFETY:` comments.
- [Clippy Lints (stable, 0.1.100)](https://clippy.rust-lang.org/stable/index.html): the group and default level of `cast_possible_truncation`, `cast_sign_loss`, `cast_possible_wrap`, `cast_lossless` (pedantic, allow), `as_conversions` (restriction, allow), `allow_attributes` and `allow_attributes_without_reason` (restriction, allow), `todo`, `unimplemented` (restriction, allow), `undocumented_unsafe_blocks` (restriction, allow), `missing_safety_doc` (style, warn, public unsafe fns), `let_underscore_must_use`, `unused_result_ok` (restriction, allow). The note that `allow_attributes` only checks outer attributes. The `// SAFETY:` placement rule.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): `#[expect]` stabilised in 1.81.0, `&raw const` and `&raw mut` in 1.82.0, `LazyLock` in 1.80.0, `cast_signed` and `cast_unsigned` in 1.87.0, `ExitCode` in 1.61.0, const `Mutex::new` in 1.63.0.
- [unsafe_op_in_unsafe_fn warning, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-op-in-unsafe-fn.html): the lint warns by default in edition 2024.
- [Unsafe extern blocks, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-extern.html): `extern` blocks must be `unsafe extern` in 2024.
- [Unsafe attributes, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-attributes.html): `no_mangle`, `export_name`, `link_section` must be wrapped in `unsafe(...)` in 2024.
- [Disallow references to static mut, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/static-mut-references.html): `static_mut_refs` is deny by default in 2024, and the alternatives: atomics, `Mutex` or `RwLock`, `OnceLock` or `LazyLock`.
- [mem::transmute, std docs](https://doc.rust-lang.org/stable/std/mem/fn.transmute.html): "transmute should be the absolute last resort", the Alternatives section (`from_ne_bytes`, `from_le_bytes`, `from_be_bytes`, reborrows, `MaybeUninit`).
- [mem::forget, std docs](https://doc.rust-lang.org/stable/std/mem/fn.forget.html): resources linger, and "ManuallyDrop is typically preferred".
- [process::exit, std docs](https://doc.rust-lang.org/stable/std/process/fn.exit.html): no destructors on the current stack or any other thread's stack run, prefer returning `ExitCode` or `Result` from `main`.
- [Box, method leak, std docs](https://doc.rust-lang.org/stable/std/boxed/struct.Box.html#method.leak): "mainly useful for data that lives for the remainder of the program's life".
- [todo!](https://doc.rust-lang.org/stable/std/macro.todo.html), [unimplemented!](https://doc.rust-lang.org/stable/std/macro.unimplemented.html) and [unreachable!](https://doc.rust-lang.org/stable/std/macro.unreachable.html), std docs: each always panics, `todo!` and `unimplemented!` let code type-check.
- [MaybeUninit, std docs](https://doc.rust-lang.org/stable/std/mem/union.MaybeUninit.html): uninitialised `bool` and integers are undefined behaviour, `MaybeUninit` is the tool.
- [NonNull, std docs](https://doc.rust-lang.org/stable/std/ptr/struct.NonNull.html): "`*mut T` but non-zero and covariant".
- [TryFrom, std docs](https://doc.rust-lang.org/stable/std/convert/trait.TryFrom.html): "The From trait is intended for perfect conversions", `TryFrom` for conversions that may fail, the `i64` to `i32` example, and the implementor list (`TryFrom<u64> for usize`, `TryFrom<usize> for u64`).
- [u32, std docs](https://doc.rust-lang.org/stable/std/primitive.u32.html): `from_le_bytes` exists (since 1.32.0).
- [Warn-by-default lints, the rustc book](https://doc.rust-lang.org/stable/rustc/lints/listing/warn-by-default.html): `unnecessary_transmutes`, `unused_must_use` and `unfulfilled_lint_expectations` are warn by default. Read again on 2026-12-20 for "Warnings your own change caused": `dead_code`, `unused_variables`, `unused_imports` and `unused_mut` are on the same list, and the `unused_variables` entry shows the compiler's own hint to prefix the name with an underscore.
- [git-grep, Git documentation](https://git-scm.com/docs/git-grep), opened 2026-12-20: it searches "the tracked files in the work tree"; `--untracked` adds untracked files; `--no-exclude-standard` is "Only useful with `--untracked`", so ignored files are skipped unless it is given; `-n` prefixes the line number; `-E` selects POSIX extended regexp.
- [Miri README](https://github.com/rust-lang/miri/blob/master/README.md) (read as raw markdown): nightly only, "Miri tests one of many possible executions of your program", "has no access to most platform-specific APIs or FFI", "Miri fundamentally cannot ensure that your code is sound".
- [CRUST-Bench: A Comprehensive Benchmark for C-to-safe-Rust Transpilation](https://arxiv.org/html/2504.15254v3): "the occurrence of unsafe code is rare. This can be attributed to our prompt design, which explicitly instructs models to avoid using unsafe Rust features." The models tested include o3, o1, GPT-4o, Claude Opus 4, Claude 3.7 and 3.5 Sonnet, and Gemini 1.5 Pro.

Probe: [probes/escape-hatches.md](../../reviews/rust-correctness/probes/escape-hatches.md), 32 blocks. Added after review: `dead_code`, `unused_variables`, `unused_imports` and `unused_mut` firing on one block, the same code silent once the names carry an underscore prefix, and a trait parameter with the prefix. It compiles which discards and hatches are clean by default and which lint reports each (`let _ =`, `.ok();`, `Box::leak`, `mem::forget`, `process::exit`, `#![allow]`), `#[expect]` with no reason, every row of the cast table as compile-time assertions, each of the five cast lints alone, the `From` and `TryFrom` gaps (E0277), E0502 inside `unsafe`, the unsafe lints (`missing_safety_doc`, `undocumented_unsafe_blocks`, `static_mut_refs`, `unnecessary_transmutes`), the `from_*_bytes` and `to_bits` functions, and E0793.

### async.md

[async.md](./resources/async.md)

The Tokio, tokio-util, async-trait and trait-variant pages are each library's own documentation.

- [tokio (crate root), docs.rs](https://docs.rs/tokio/1.54.2/tokio/index.html#cpu-bound-tasks-and-blocking-code): the quote "code that spends a long time without reaching an .await will prevent other tasks from running", core threads and blocking threads, rayon or a separate pool for CPU-bound work with a oneshot for the result, the "macros" feature enables `#[tokio::main]` and `#[tokio::test]`.
- [spawn_blocking, docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/fn.spawn_blocking.html): "bounded blocking work that eventually finishes", prefer a dedicated thread for long-lived work, the thread limit is very large so use a semaphore or rayon for many CPU-bound jobs, it cannot be aborted once started, runtime shutdown waits for started blocking tasks.
- [spawn, docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/fn.spawn.html): the task starts immediately even if the `JoinHandle` is not awaited, it must be `Send`.
- [tokio::task (module), docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/index.html): cancellation: `abort` shuts the task down the next time it yields at an `.await`, shutting down the runtime cancels all tasks, an aborted task may still finish normally.
- [JoinHandle, docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/struct.JoinHandle.html): dropping the handle detaches the task, which keeps running and whose return value is lost. Awaiting `&mut JoinHandle` is cancel safe.
- [JoinError, docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/struct.JoinError.html): `is_cancelled`, `is_panic`.
- [JoinSet, docs.rs](https://docs.rs/tokio/1.54.2/tokio/task/struct.JoinSet.html): tasks are returned in the order they complete, dropping the set aborts all tasks, `join_next` is cancel safe.
- [tokio::sync::Mutex, docs.rs](https://docs.rs/tokio/1.54.2/tokio/sync/struct.Mutex.html): both quotes in "Which mutex", the IO resource use case, the pattern of a struct with non-async methods.
- [select!, docs.rs](https://docs.rs/tokio/1.54.2/tokio/macro.select.html): the losing branches are cancelled, the lists of cancel safe and not cancel safe methods, "when an asynchronous method is cancelled, that always happens at an .await", the definition of cancel safety, "cancelling something that is not cancellation safe is not necessarily wrong".
- [timeout, docs.rs](https://docs.rs/tokio/1.54.2/tokio/time/fn.timeout.html): an error is returned and the future is cancelled when the duration elapses.
- [AsyncReadExt, docs.rs](https://docs.rs/tokio/1.54.2/tokio/io/trait.AsyncReadExt.html): `read` is cancel safe, `read_exact` is not ("some data may already have been read into buf").
- mpsc [Receiver](https://docs.rs/tokio/1.54.2/tokio/sync/mpsc/struct.Receiver.html) and [Sender](https://docs.rs/tokio/1.54.2/tokio/sync/mpsc/struct.Sender.html), docs.rs: `recv` is cancel safe. A cancelled `send` did not send, and the message is dropped.
- [Interval, docs.rs](https://docs.rs/tokio/1.54.2/tokio/time/struct.Interval.html): `tick` is cancel safe.
- [Runtime](https://docs.rs/tokio/1.54.2/tokio/runtime/struct.Runtime.html#method.block_on) and [Handle](https://docs.rs/tokio/1.54.2/tokio/runtime/struct.Handle.html), docs.rs: `block_on` panics "if called within an asynchronous execution context".
- [tokio::main](https://docs.rs/tokio/1.54.2/tokio/attr.main.html) and [tokio::test](https://docs.rs/tokio/1.54.2/tokio/attr.test.html), docs.rs: the macro expands to a sync function that starts a runtime, multi-thread is the default flavor for `main`, "The default test runtime is single-threaded. Each test gets a separate current-thread runtime", the multi-thread runtime needs `rt-multi-thread`.
- [tokio::sync (module), docs.rs](https://docs.rs/tokio/1.54.2/tokio/sync/index.html): what oneshot, mpsc, broadcast and watch are for.
- [tokio::sync::mpsc (module), docs.rs](https://docs.rs/tokio/1.54.2/tokio/sync/mpsc/index.html): bounded channels give backpressure, the unbounded `send` completes immediately and works from sync code, `blocking_send` and `blocking_recv` for sync code.
- [tokio::sync::broadcast (module), docs.rs](https://docs.rs/tokio/1.54.2/tokio/sync/broadcast/index.html): `RecvError::Lagged`.
- [CancellationToken, docs.rs](https://docs.rs/tokio-util/0.7.20/tokio_util/sync/struct.CancellationToken.html): `cancelled()` resolves when cancellation is requested and is cancel safe, the select example.
- [Graceful Shutdown, tokio.rs](https://tokio.rs/tokio/topics/shutdown): clone the token into each task, tasks may run a shutdown procedure, then wait for them.
- [Shared state, Tokio tutorial](https://tokio.rs/tokio/tutorial/shared-state): the runtime can move a task between threads at every `.await`, `drop(lock)` before the `.await` does not work because Send is computed from scope information only, holding a lock across an `.await` can deadlock.
- [Spawning, Tokio tutorial](https://tokio.rs/tokio/tutorial/spawning): the `'static` and `Send` bounds on spawned tasks.
- [Announcing async fn and return-position impl Trait in traits, Rust Blog](https://blog.rust-lang.org/2023/12/21/async-fn-rpit-in-traits/): stable in 1.75, the public-trait warning, callers cannot add bounds, `trait_variant::make` is recommended and published by the rust-lang org, no dynamic dispatch, async-trait still needed for older Rust and for dyn, impls may mix `async fn` and `-> impl Future`.
- [async-trait 0.1.92, docs.rs](https://docs.rs/async-trait/0.1.92/async_trait/): the E0038 example for `dyn Trait`, and that the macro turns async fns into methods returning `Pin<Box<dyn Future + Send + 'async_trait>>`.
- [trait_variant::make (0.1.3), docs.rs](https://docs.rs/trait-variant/latest/trait_variant/attr.make.html): the `#[trait_variant::make(IntFactory: Send)]` form keeps the original trait and creates a second one with `Send` bounds.
- [Functions, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/functions.html#async-functions): "Async functions do no work when called".
- [Closure expressions, The Rust Reference](https://doc.rust-lang.org/stable/reference/expressions/closure-expr.html#async-closures): async closures, "only available beginning with Rust 2018".
- [AsyncFn](https://doc.rust-lang.org/stable/std/ops/trait.AsyncFn.html) and [AsyncFnMut](https://doc.rust-lang.org/stable/std/ops/trait.AsyncFnMut.html), std docs: stable since 1.85.0, and `CallRefFuture` is a nightly-only associated type (`async_fn_traits`).
- [Announcing Rust 1.85.0 and Rust 2024, Rust Blog](https://blog.rust-lang.org/2025/02/20/Rust-1.85.0/): async closures can borrow from their captures, which `|| async {}` cannot.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): 1.75.0 async fn in traits, 1.77.0 "Support async recursive calls (as long as they have indirection)", 1.85.0 async closures and `AsyncFn*` in the prelude in all editions.
- [E0733, Error codes index](https://doc.rust-lang.org/stable/error_codes/E0733.html): recursion in an async fn needs `Box::pin`.
- [Clippy Lints (stable)](https://clippy.rust-lang.org/stable/index.html): `await_holding_lock` and `await_holding_refcell_ref` (suspicious, warn), `let_underscore_future` (suspicious, warn), `large_futures` (pedantic, allow, suggests `Box::pin`).
- [Warn-by-default lints, the rustc book](https://doc.rust-lang.org/stable/rustc/lints/listing/warn-by-default.html): `async_fn_in_trait` and `unused_must_use`.
- [Changes to the prelude, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/prelude.html): `Future` and `IntoFuture` are in the 2024 prelude.
- [Introduction, Asynchronous Programming in Rust (the Async Book)](https://rust-lang.github.io/async-book/): "this guide is currently undergoing a rewrite". Opened only to confirm that, not used as a source.
- [Keyword async, std docs](https://doc.rust-lang.org/stable/std/keyword.async.html): code is only evaluated when the returned future is awaited. Opened, not cited in the file.

Probe: [probes/async.md](../../reviews/rust-correctness/probes/async.md), 39 blocks. Added after review: E0728 in a function and in an iterator closure, the `for` loop fix, and E0277 `is not a future`. It compiles every claim that one crate can show: blocking calls compiling with no warning, the spawn errors (E0521, E0373, the Send error) with their fixes, guards and `RefCell` borrows across an `.await` with the Clippy lints, the `JoinError`, `Elapsed` and `JoinSet` types, async fn in traits, async closures on both editions and the older closure shape failing, `AsyncFn` against `Fn() -> Fut` for spawning, `Box::pin` for recursion and `large_futures`, the runtime entry points, and every channel constructor and method in the channel table.

### edition-2024.md

[edition-2024.md](./resources/edition-2024.md)

The Edition Guide chapters were read through the [single-page version](https://doc.rust-lang.org/stable/edition-guide/print.html). Each chapter URL below was then fetched on its own to confirm it returns 200 and carries the title cited.

- [Creating a new project](https://doc.rust-lang.org/stable/edition-guide/editions/creating-a-new-project.html): `cargo new` writes the latest edition (`edition = "2024"`), the `--edition` flag.
- [Transitioning an existing project to a new edition](https://doc.rust-lang.org/stable/edition-guide/editions/transitioning-an-existing-project-to-a-new-edition.html): the five migration steps in order (cargo update, cargo fix --edition, set edition, build or test, cargo fmt). "If there's no edition key, Cargo will default to Rust 2015." Doc tests are not updated by cargo fix. Separate commits are suggested for the update and the reformat. "roughly a three year window before the next edition". Read again on 2026-12-20: the page lists `cargo update` as the first step and does not mention that `cargo fix` refuses a tree with uncommitted changes. That refusal is a run.
- [Advanced migrations](https://doc.rust-lang.org/stable/edition-guide/editions/advanced-migrations.html): cargo fix works on one configuration at a time (`--all-features`, `--target`), macros and proc macros and build-script output are not fixed, doc tests are not fixed, the lint group is `rust-2024-compatibility`.
- [Rust 2024](https://doc.rust-lang.org/stable/edition-guide/rust-2024/index.html): release version 1.85.0.
- [RPIT lifetime capture rules](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rpit-lifetime-capture.html): 2024 captures all in-scope lifetimes, `use<..>` since 1.82 in all editions, cargo fix adds `+ use<>`.
- [if let temporary scope](https://doc.rust-lang.org/stable/edition-guide/rust-2024/temporary-if-let-scope.html): temporaries are dropped before `else`, the RwLock deadlock example, `match` keeps the 2021 timing, cargo fix rewrites to `match` and the Guide says to review and revert where not needed.
- [let chains in if and while](https://doc.rust-lang.org/stable/edition-guide/rust-2024/let-chains.html): edition 2024 only, because it needs the if let rescope.
- [Tail expression temporary scope](https://doc.rust-lang.org/stable/edition-guide/rust-2024/temporary-tail-expr-scope.html): the drop order change, the E0597 and `{ &String::from("1234") }.len()` examples, `tail_expr_drop_order` warns and changes nothing.
- [Match ergonomics reservations](https://doc.rust-lang.org/stable/edition-guide/rust-2024/match-ergonomics.html): the `mut`, `ref` and `&` rules, the fully explicit rewrites.
- [Unsafe extern blocks](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-extern.html): required on 2024, `safe` and `unsafe` items, the syntax in all editions since 1.82.
- [Unsafe attributes](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-attributes.html): `export_name`, `link_section`, `no_mangle`, the syntax since 1.82.
- [unsafe_op_in_unsafe_fn warning](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-op-in-unsafe-fn.html): warn by default on 2024.
- [Disallow references to static mut](https://doc.rust-lang.org/stable/edition-guide/rust-2024/static-mut-references.html): `static_mut_refs` is deny by default, no automatic migration, the alternatives (atomics, locks, OnceLock, raw pointers).
- [Never type fallback change](https://doc.rust-lang.org/stable/edition-guide/rust-2024/never-type-fallback.html): "no longer edition-specific as of Rust 1.100", the `f()?;` example and the `f::<()>()?;` fix.
- [Macro fragment specifiers](https://doc.rust-lang.org/stable/edition-guide/rust-2024/macro-fragment-specifiers.html): `expr` matches `const` and `_`, `expr_2021`, cargo fix rewrites every `expr` and the Guide says most can be reverted.
- [Missing macro fragment specifiers](https://doc.rust-lang.org/stable/edition-guide/rust-2024/missing-macro-fragment-specifiers.html): a hard error in all editions since 1.89.
- [gen keyword](https://doc.rust-lang.org/stable/edition-guide/rust-2024/gen-keyword.html): reserved, `r#gen`.
- [Reserved syntax](https://doc.rust-lang.org/stable/edition-guide/rust-2024/reserved-syntax.html): `#"foo"#` and `##`, the fix is inserting spaces.
- [Changes to the prelude](https://doc.rust-lang.org/stable/edition-guide/rust-2024/prelude.html): `Future`, `IntoFuture`, a fully qualified call as the fix.
- [Add IntoIterator for `Box<[T]>`](https://doc.rust-lang.org/stable/edition-guide/rust-2024/intoiterator-box-slice.html): `.into_iter()` yields values on 2024, `.iter()` keeps references.
- [Newly unsafe functions](https://doc.rust-lang.org/stable/edition-guide/rust-2024/newly-unsafe-functions.html): `set_var`, `remove_var`, `before_exec`, `pre_exec` replaced `before_exec`.
- [Cargo: Rust-version aware resolver](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-resolver.html): edition 2024 implies `resolver = "3"`, virtual workspaces must set it.
- [Cargo: Table and key name consistency](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-table-key-names.html): the six removed names.
- [Cargo: Override inherited default-features](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-inherited-default-features.html): rejected on 1.85 to 1.98, overrides from 1.99.
- [Rustdoc combined tests](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-doctests.html): one binary, `standalone_crate`, `Location` and `type_name`.
- [Rustdoc nested include! change](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-nested-includes.html): the path is relative to the Markdown file.
- [Rustfmt: Style edition](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustfmt-style-edition.html): the `style_edition` key, `cargo fmt` follows the Cargo edition.
- [Rust release notes](https://doc.rust-lang.org/stable/releases.html): [1.85.0](https://doc.rust-lang.org/stable/releases.html#version-1850-2025-02-20) "The 2024 Edition is now stable", "Stabilize async closures", "Add AsyncFn* to the prelude in all editions". [1.88.0](https://doc.rust-lang.org/stable/releases.html#version-1880-2025-06-26) "Stabilize #![feature(let_chains)] in the 2024 edition". [1.82.0](https://doc.rust-lang.org/stable/releases.html#version-1820-2024-10-17) unsafe extern, unsafe attributes, `+ use<'lt>`. 1.87.0 `use<..>` in traits. 1.83.0 `expr_2021`. 1.89.0 missing_fragment_specifier is an unconditional error. [1.99.0](https://doc.rust-lang.org/stable/releases.html#version-1990-2026-10-01) "Workspace members on edition 2024 or later can now override an inherited workspace dependency's default-features". [1.100.0](https://doc.rust-lang.org/stable/releases.html#version-11000-2026-11-12) "The never type fallback was changed to ! on all editions".
- [std::env::set_var](https://doc.rust-lang.org/stable/std/env/fn.set_var.html): sound in a single-threaded program, "To pass an environment variable to a child process, you can instead use Command::env".
- [rand `Rng`](https://docs.rs/rand/latest/rand/trait.Rng.html) (the library's own docs): opened to look for the current name of `gen`. The page did not answer it, so the file names no replacement and points to names-and-paths.md.

Probe: [probes/edition-2024.md](../../reviews/rust-correctness/probes/edition-2024.md), 41 blocks. It compiles each edition change on both editions: what is clean on 2021 and an error on 2024 (unsafe attributes, `remove_var`, patterns, `gen`, `static mut` references, block tail borrows, `Box<[T]>::into_iter`, the prelude, reserved syntax), what is an error on 2021 and clean on 2024 (tail expression borrow, the `expr` fragment, unqualified `Future`), the fix for each, the never type fallback, and the missing fragment specifier.

### std-replacements.md

[std-replacements.md](./resources/std-replacements.md)

- [Rust release notes](https://doc.rust-lang.org/stable/releases.html), with the sections for [1.84.0](https://doc.rust-lang.org/stable/releases.html#version-1840-2025-01-09) and [1.100.0](https://doc.rust-lang.org/stable/releases.html#version-11000-2026-11-12): every "Since" number in the three tables. Read as one page and searched by item. Per version: 1.43 integer associated constants. 1.59 `available_parallelism`, `iter::zip`. 1.60 `abs_diff`. 1.62 `cargo add`. 1.63 `thread::scope`, `array::from_fn`. 1.65 `let else`. 1.66 `cargo remove`. 1.70 `OnceLock`, `cell::OnceCell`, `IsTerminal`, `is_some_and`. 1.73 unsigned `div_ceil`. 1.74 `[lints]`. 1.75 `async fn` in traits. 1.77 C-string literals, `chunk_by`. 1.78 `wasm32-wasip1` added. 1.79 inline `const {}`, `path::absolute`, MSRV-aware `cargo add`. 1.80 `LazyCell`, `LazyLock`. 1.81 `#[expect]`, `core::error`. 1.82 `&raw const`, `is_none_or`, `repeat_n`. 1.84 `isqrt`, resolver v3, `wasm32-wasi` removed, next-generation solver in coherence. 1.85 `midpoint`, `home_dir` Windows fix. 1.86 trait upcasting, `get_disjoint_mut`. 1.87 `io::pipe`, `Vec::extract_if`, `is_multiple_of`, signed `midpoint`, `home_dir` undeprecated. 1.88 let chains, `HashMap::extract_if`. 1.89 `File::lock`. 1.90 multi-package publishing. 1.91 `BTreeMap::extract_if`. 1.93 `fmt::from_fn`. 1.94 `array_windows`, `LazyLock::get`. 1.95 `cfg_select!`, `if let` guards. 1.96 `assert_matches!`. 1.97 `build.warnings`. 1.98 `bool::ok_or`. 1.99 legacy integral modules fully deprecated. 1.100 never type, `Infallible` alias, custom allocators and the listed `Box`/`Vec` APIs, `mem::DropGuard`, Cargo lints, "Enable next solver by default in orphanck".
- [Cargo changelog](https://doc.rust-lang.org/nightly/cargo/CHANGELOG.html): Cargo 1.82 "Added cargo info command". Cargo 1.100 "Stabilize Cargo's own linting system", `[lints.cargo]`, `cargo::unused_dependencies`. Every `-Zscript` entry sits under "Nightly only".
- [Lints, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/lints.html): `unused_dependencies` is warn by default, its "Drawbacks" list (dev-dependencies unchecked, `--bin`, `-p`, the feature false positive). Read again on 2026-12-20: each lint entry carries "Minimal package.rust-version: 1.79.0".
- [Configuration, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/config.html): the `build.warnings` values, `CARGO_BUILD_WARNINGS`, local packages and lint warnings only, respected as of 1.97.
- [Dependency resolution, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/resolver.html): resolver 3 sets `incompatible-rust-versions` to `fallback`, which prefers versions at or below your Rust version.
- [Rust Version, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html): what the field means.
- [Overrides, the rustup book](https://rust-lang.github.io/rustup/overrides.html): `rust-toolchain.toml` and its `channel` key.
- [LazyLock, std docs](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html): opened; no separate claim rests on it.
- [OnceLock, std docs](https://doc.rust-lang.org/stable/std/sync/struct.OnceLock.html): `get_or_try_init` is marked nightly-only.
- [File, std docs](https://doc.rust-lang.org/stable/std/fs/struct.File.html): "This lock may be advisory or mandatory". Read again on 2026-12-29: "On Windows, locking a file will fail if the file is opened only for append."
- [pipe, std docs](https://doc.rust-lang.org/stable/std/io/fn.pipe.html), read 2026-12-29: "A write on a PipeWriter blocks when the pipe is full", and an application should not rely on a particular capacity.
- [available_parallelism, std docs](https://doc.rust-lang.org/stable/std/thread/fn.available_parallelism.html): the return type, an approximation, not cached.
- [home_dir, std docs](https://doc.rust-lang.org/stable/std/env/fn.home_dir.html): points to other folders for config data.
- [absolute, std docs](https://doc.rust-lang.org/stable/std/path/fn.absolute.html): no filesystem access, no symlink resolution.
- [Vec, std docs](https://doc.rust-lang.org/stable/std/vec/struct.Vec.html): the `extract_if` signature, elements stay if the iterator is not exhausted.
- [HashMap, std docs](https://doc.rust-lang.org/stable/std/collections/struct.HashMap.html): `extract_if` 1.88, `get_disjoint_mut` "Panics if any keys are overlapping".
- [assert_matches, std docs](https://doc.rust-lang.org/stable/std/macro.assert_matches.html): 1.96, the example imports it.
- [cfg_select, std docs](https://doc.rust-lang.org/stable/std/macro.cfg_select.html): 1.95.
- [bool, std docs](https://doc.rust-lang.org/stable/std/primitive.bool.html): `ok_or` 1.98, an eager argument.
- [DropGuard, std docs](https://doc.rust-lang.org/stable/std/mem/struct.DropGuard.html): 1.100. The `let_underscore_drop_guard` lint is in the 1.101.0 release notes, and `Deny` in `compiler/rustc_lint/src/let_underscore.rs` at tag 1.101.0.
- `clippy_lints/src/operators/manual_is_multiple_of.rs`, compared at tags 1.100.1 and 1.101.0 on 2026-12-29: 1.101.0 skips a literal divisor. Neither changelog mentions it.
- [from_fn, std docs](https://doc.rust-lang.org/stable/std/fmt/fn.from_fn.html): 1.93.
- [Allocator, std docs](https://doc.rust-lang.org/stable/std/alloc/trait.Allocator.html): opened; no separate claim rests on it.
- [The Rust Standard Library index](https://doc.rust-lang.org/stable/std/index.html): no serialization or regex module, `random` listed as experimental.
- [Futures and the Async Syntax, the Book](https://doc.rust-lang.org/stable/book/ch17-01-futures-and-syntax.html): "Most languages that support async bundle a runtime, but Rust does not."
- [cargo-machete README](https://github.com/bnjbvr/cargo-machete) (the tool's own docs): "detects unused dependencies in Rust projects, in a fast (yet imprecise) way", and it has a false positives section.
- [cargo-udeps README](https://github.com/est31/cargo-udeps) (the tool's own docs): "it needs Rust nightly to actually run".
- docs.rs pages (each library's own docs), opened to confirm the item named in an "Old habit" cell exists under that name. All returned 200 with the matching title: [lazy_static](https://docs.rs/lazy_static/latest/lazy_static/macro.lazy_static.html), [once_cell sync Lazy](https://docs.rs/once_cell/latest/once_cell/sync/struct.Lazy.html), [once_cell sync OnceCell](https://docs.rs/once_cell/latest/once_cell/sync/struct.OnceCell.html), [once_cell unsync OnceCell](https://docs.rs/once_cell/latest/once_cell/unsync/struct.OnceCell.html), [async_trait](https://docs.rs/async-trait/latest/async_trait/attr.async_trait.html), [atty is](https://docs.rs/atty/latest/atty/fn.is.html), [is-terminal IsTerminal](https://docs.rs/is-terminal/latest/is_terminal/trait.IsTerminal.html), [num_cpus get](https://docs.rs/num_cpus/latest/num_cpus/fn.get.html), [crossbeam scope](https://docs.rs/crossbeam/latest/crossbeam/fn.scope.html), [fs2 FileExt](https://docs.rs/fs2/latest/fs2/trait.FileExt.html), [fd-lock RwLock](https://docs.rs/fd-lock/latest/fd_lock/struct.RwLock.html), [os_pipe pipe](https://docs.rs/os_pipe/latest/os_pipe/fn.pipe.html), [dirs home_dir](https://docs.rs/dirs/latest/dirs/fn.home_dir.html), [path-absolutize Absolutize](https://docs.rs/path-absolutize/latest/path_absolutize/trait.Absolutize.html), [itertools repeat_n](https://docs.rs/itertools/latest/itertools/fn.repeat_n.html), [itertools zip](https://docs.rs/itertools/latest/itertools/fn.zip.html), [Itertools](https://docs.rs/itertools/latest/itertools/trait.Itertools.html) (has `chunk_by` and `tuple_windows`), [array_init](https://docs.rs/array-init/latest/array_init/fn.array_init.html), [num-integer Integer](https://docs.rs/num-integer/latest/num_integer/trait.Integer.html), [scopeguard guard](https://docs.rs/scopeguard/latest/scopeguard/fn.guard.html), [cfg_if](https://docs.rs/cfg-if/latest/cfg_if/macro.cfg_if.html), [assert_matches](https://docs.rs/assert_matches/latest/assert_matches/macro.assert_matches.html), [cstr](https://docs.rs/cstr/latest/cstr/macro.cstr.html). `cargo-edit`, `cargo-udeps` and `cargo-machete` were confirmed as crates with `cargo +1.100.1 info`.

Probe: [probes/std-replacements.md](../../reviews/rust-correctness/probes/std-replacements.md), 25 blocks. Added after review: a `OnceLock` accessor in place of a `LazyLock` static, and E0015 on a `static` initialised with `String::from`. It compiles the 22 table rows with no sample in the file (each std replacement in use), the catches that fail or warn (E0658 for `get_or_try_init` and signed `div_ceil`, E0119 for `Infallible` and `!`, `assert_matches!` with no `use`, an unfulfilled `#[expect]`, `clippy::unnecessary_map_or`, the deprecated `std::u8::MIN`), `std::random` and each "Still unstable" row as E0658, and the allocator split between stable and unstable APIs.

### toolchain-and-lints.md

[toolchain-and-lints.md](./resources/toolchain-and-lints.md)

- [Overrides, rustup book](https://rust-lang.github.io/rustup/overrides.html): `rust-toolchain.toml` applies to its directory and below; the `channel` forms (`stable`, `beta`, `nightly`, a version, an optional date); `components` are extra components to install; a `+toolchain` argument is first in the override order, ahead of the toolchain file.
- [The Manifest Format, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/manifest.html): `edition` affects all targets in the package; the `[lints]` section: tables per tool, the levels `forbid`, `deny`, `warn`, `allow`, `priority` ("lower (particularly negative) numbers have lower priority, being overridden by higher numbers"), the tool is the part before `::`, it applies to the current package only, "MSRV: Respected as of 1.74".
- [Rust Version, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html): `rust-version` is the supported toolchain version; Cargo reports an error on an older toolchain; `--ignore-rust-version`; Clippy's `incompatible_msrv` uses it.
- [Dependency Resolution, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/resolver.html): resolver `"3"` is the edition 2024 default, requires Rust 1.84, and switches `resolver.incompatible-rust-versions` to `fallback` ("the resolver will prefer packages with a Rust version that is less than or equal to your own Rust version"); `"2"` is the edition 2021 default; the quoted sentence on feature unification across `--workspace` and multiple `-p`; virtual workspaces set the resolver in `[workspace]`.
- [Cargo: Rust-version aware resolver, Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-resolver.html): `edition = "2024"` implies `resolver = "3"`; virtual workspaces must set it explicitly. Cross-check only, not cited in the file.
- [Cargo.toml vs Cargo.lock, Cargo Book](https://doc.rust-lang.org/stable/cargo/guide/cargo-toml-vs-cargo-lock.html): `Cargo.lock` holds exact dependency information, "is maintained by Cargo and should not be manually edited".
- [Workspaces, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/workspaces.html): virtual manifest; `-p` and `--workspace`; `default-members`; `[workspace.package]` with `key.workspace = true`; `[workspace.dependencies]` (cannot be `optional`, `features` are additive); `[workspace.lints]` with `[lints] workspace = true`. The page gives no way to inherit and also override lints.
- [Specifying Dependencies, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/specifying-dependencies.html): a member can add `optional` and `features` to an inherited dependency.
- [Features, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/features.html): the union of features, "features should be additive"; `default-features = false` may not disable defaults if another dependent enables them; optional dependencies and the implicit feature; `dep:` since 1.60; `--features`, `--all-features`, `--no-default-features`; mutually exclusive features and `compile_error!`; `cargo tree -e features` and `-i`.
- [Lint Levels, rustc book](https://doc.rust-lang.org/stable/rustc/lints/levels.html): the six levels; `expect` is attribute only and warns `unfulfilled_lint_expectations`; `force-warn` is flag only and survives `--cap-lints`; `forbid` cannot be lowered; attributes beat CLI flags except `-F`; `--force-warn` and `--cap-lints` beat attributes; later flags win; inner attributes win; the `warnings` group; Cargo passes `--cap-lints allow` for dependencies; the `reason` parameter.
- [Lint Groups, rustc book](https://doc.rust-lang.org/stable/rustc/lints/groups.html): `warnings` is "All lints that are set to issue warnings".
- [Lints, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/lints.html): `[lints.cargo]`; `unused_dependencies` is warn by default, checks `[dependencies]` and `[build-dependencies]` of selected packages and never `[dev-dependencies]`; `missing_lints_inheritance` is warn by default, an empty `[lints]` table states the opt-out. Read again on 2026-12-20: both lints carry "Minimal package.rust-version: 1.79.0".
- [Cargo Specifics, Checking Conditional Configurations, rustc book](https://doc.rust-lang.org/stable/rustc/check-cfg/cargo-specifics.html): the `unexpected_cfgs = { level = "warn", check-cfg = ['cfg(has_foo)'] }` syntax; `cargo::rustc-check-cfg`; Cargo declares feature names as expected cfgs.
- [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html): `[lints]` stabilised in 1.74; `--check-cfg` and the `unexpected_cfgs` lint config in 1.80; `#[expect]` in 1.81; resolver v3 in 1.84; edition 2024 in 1.85; `build.warnings` in 1.97; Cargo's own linting system and `cargo::unused_dependencies` in 1.100.
- [Cargo Changelog, nightly copy](https://doc.rust-lang.org/nightly/cargo/CHANGELOG.html): "Stabilize Cargo's own linting system" under Cargo 1.100; hyphenated lint names deprecated in 1.99; "Stabilize build.warnings config" under 1.97. The stable copy of this page has an empty "Added" list for 1.100, so the release notes are cited instead.
- [Clippy's Lints, Clippy book](https://doc.rust-lang.org/stable/clippy/lints.html): every group description and all quotes in the groups table and the `pedantic` and `restriction` bullets.
- [Usage, Clippy book](https://doc.rust-lang.org/stable/clippy/usage.html): default lints are in `clippy::all`; restriction lints can contradict other lints; "Since Cargo 1.97, the recommended way to do this is by using the `build.warnings` config option"; `-Dwarnings` "will invalidate build caches".
- [Configuring Clippy, Clippy book](https://doc.rust-lang.org/stable/clippy/configuration.html): `clippy.toml` or `.clippy.toml`, the search order (config dir env var, manifest directory, then parents); it holds `variable = value` settings; `[lints.clippy]` in `Cargo.toml` sets levels.
- [Lint Configuration, Clippy book](https://doc.rust-lang.org/stable/clippy/lint_configuration.html): `allow-unwrap-in-tests` ("Whether `unwrap` should be allowed in test functions or `#[cfg(test)]`"), `allow-expect-in-tests`, `msrv` ("Defaults to the `rust-version` field in `Cargo.toml`", and it lists `allow_attributes` and `allow_attributes_without_reason` as affected), `future-size-threshold` (16384), `check-incompatible-msrv-in-tests` (default false).
- [rust-clippy pull request 16786](https://github.com/rust-lang/rust-clippy/pull/16786), read 2026-12-29 (in the Clippy changelog under Rust 1.100): `allow-unwrap-in-tests` covers integration tests. The check is `path.starts_with("tests")`, unchanged at tag 1.101.0, and Cargo passes the path from the workspace root. So a member crate is not covered, which was also run.
- [Clippy Lints, stable list](https://clippy.rust-lang.org/stable/index.html): the group and default level of every lint in the baseline table and the extras table, `lint_groups_priority` (correctness, deny) and `blanket_clippy_restriction_lints` (suspicious, warn). Parsed with a node script: 849 entries, 17 of them deprecated. The older address, `rust-lang.github.io/rust-clippy/stable/index.html`, answered 301 to this one on 2026-12-20. The page shows "Total number: 832" and a "Default" group filter.
- [Configuration, Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/config.html): `build.warnings`, the values `warn`, `allow`, `deny`, env `CARGO_BUILD_WARNINGS`, local packages only, "MSRV: Respected as of 1.97".
- [Rustfmt: Style edition, Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustfmt-style-edition.html): `style_edition`; `cargo fmt` uses the edition in `Cargo.toml`, bare `rustfmt` defaults to 2015; set it in `rustfmt.toml`.
- [Configuring Rustfmt, rustfmt repository](https://github.com/rust-lang/rustfmt/blob/main/Configurations.md): `rustfmt.toml` or `.rustfmt.toml`; the `style_edition` default and inference. Read as the raw file from the repository. Opened again on 2026-12-20 on the `main` branch: `style_edition` is stable with default "2015", and the page has no `file_lines` entry.
- [rustfmt README](https://github.com/rust-lang/rustfmt/blob/main/README.md): `--check` exits 0 when nothing would change and 1 otherwise. Cross-check only.

No probe file. The file's three samples and its two full `Cargo.toml` samples are checked by the checker, and its other claims are runs listed in [validation.md](../../reviews/rust-correctness/validation.md).

### testing.md

[testing.md](./resources/testing.md)

- [Test Organization, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch11-03-test-organization.html): unit tests in `#[cfg(test)] mod tests` can test private functions; each file in `tests/` is a separate crate; `tests/common/mod.rs` for shared helpers; a binary-only crate cannot be imported by integration tests, so move logic to `src/lib.rs`.
- [Cargo Targets, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/cargo-targets.html): unit tests see private APIs, integration tests see the public API; the `doctest` field "is only relevant for libraries".
- [Documentation tests, The rustdoc book](https://doc.rust-lang.org/stable/rustdoc/write-documentation/documentation-tests.html): the tags `ignore`, `should_panic`, `no_run`, `compile_fail`, `standalone_crate` and what each does.
- [Rustdoc combined tests, The Rust Edition Guide](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-doctests.html): edition 2024 compiles doc tests into one binary, each still runs in its own process; what is not combined (`compile_fail`, an edition tag, global attributes, crate-wide attributes, macros using `$crate`); `Location` and `type_name` can change; no automatic migration.
- [cargo test, The Cargo Book](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html): `--lib`, `--test name`, `--doc`, `-p`; doc tests run for the lib target; arguments after `--` go to the test binary.
- [Tests, The rustc book](https://doc.rust-lang.org/stable/rustc/tests/index.html): filters match substrings of the full path; `--exact`, `--ignored`, `--include-ignored`, `--test-threads`, `--no-capture`, `--show-output`; "`--nocapture` is a deprecated alias for `--no-capture`".
- [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html): `assert_matches!` and `debug_assert_matches!` stabilised in 1.96.0; `--nocapture` deprecated in favour of `--no-capture` in 1.88.0.
- [Controlling How Tests Are Run, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch11-02-running-tests.html): tests run in parallel using threads by default; shared files collide; `--test-threads=1`; the output of passing tests is captured.
- [Why process-per-test?, cargo-nextest](https://nexte.st/docs/design/why-process-per-test/) (the tool's own docs), opened 2026-12-20: "nextest runs each test in a separate process".
- [set_var in std::env](https://doc.rust-lang.org/stable/std/env/fn.set_var.html): `set_var` is an `unsafe fn` because other threads may read the environment.
- [TcpListener in std::net](https://doc.rust-lang.org/stable/std/net/struct.TcpListener.html): binding port 0 asks the OS for a port, read it with `local_addr`.
- [assert_matches in std](https://doc.rust-lang.org/stable/std/macro.assert_matches.html): stable since 1.96.0; `use std::assert_matches;`; prints the value on failure; the guard syntax.
- [How to Write Tests, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch11-01-writing-tests.html): `assert_eq!` prints left and right and needs `PartialEq` and `Debug`; `should_panic` is imprecise without `expected`; `#[should_panic]` cannot be used on tests that return `Result`; use `assert!(value.is_err())`.
- [Testing, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/testing.html): a test may return a type that implements `Termination`, such as `Result<(), E>`; `#[ignore = "reason"]`; `#[should_panic(expected = "...")]` matches a substring of the panic message; ignored tests are still compiled.
- [Lint Configuration, Clippy Documentation](https://doc.rust-lang.org/stable/clippy/lint_configuration.html): `allow-unwrap-in-tests` ("Whether unwrap should be allowed in test functions or `#[cfg(test)]`", default false, affects `unwrap_used`).
- [test in tokio](https://docs.rs/tokio/1.54.2/tokio/attr.test.html) (Tokio's own documentation, version 1.54.2): needs the `macros` and `rt` features; the default is a current-thread runtime per test; `flavor = "multi_thread"` needs `rt-multi-thread`; `start_paused = true` needs `test-util`.
- [AI, Pragmatic Rust Guidelines, Microsoft](https://microsoft.github.io/rust-guidelines/guidelines/ai/index.html): M-TAUTOLOGICAL-TESTS, "Agents frequently produce tests that re-state the expected value from the same logic the code under test uses", and the advice to check a property instead.

No probe file. The file's ten samples are compiled by the checker as tests, and its other claims are runs listed in [validation.md](../../reviews/rust-correctness/validation.md).

## How the samples were checked

`node reviews/rust-correctness/checks/check-rust-snippets.mjs` compiles every `rust` block in this skill and in `reviews/rust-correctness/probes/`. The checker was rewritten on 2026-12-20 after a review of the checks, and this section describes it as it is now.

- Each block is its own crate (an example target), so one FAIL sample cannot hide another.
- Each is compiled as a test (`--profile test`) with Clippy on the pinned toolchain, with a committed `Cargo.lock` and `--locked`. The body of a `#[test]` function is type-checked, and no `fn main` is added or needed.
- Because samples are compiled as tests, code under `cfg(not(test))` would never be compiled. A block that holds that text is rejected.
- Samples are held to the lint baseline and the `clippy.toml` key that toolchain-and-lints.md recommends. `dead_code` and `unused_variables` are switched off on top of that, because a short sample never calls everything it defines.
- A block with no marker must compile with no error and no warning.
- In a marked block, every listed entry must match a diagnostic, and every diagnostic, warnings included, must match a listed entry. An extra warning fails the block.
- A marker says which diagnostics fire, not on which line. A lint that fires on another line of the block than the prose suggests still passes.
- A marker is one HTML comment that fills one line directly above its block. Blank lines between are fine. A marker that does not open and close on one line, or that is not directly above a `rust` or `toml` block, is an error. There is no prelude marker any more.
- A quoted message fragment needs at least 12 characters, so it cannot match almost any error.
- A line that opens a Rust-looking fence in any other spelling (a tilde fence, more backticks, `rust,ignore`, `rs`) fails the run, so a block cannot drop out of the check unnoticed.
- A `toml` block may carry only the three known markers: `rust-manifest`, `rust-lints: baseline` and `rust-clippy-config: baseline`.
- A full `Cargo.toml` sample (`rust-manifest`) is written out as the manifest of an empty crate that starts from the samples lockfile, and `cargo clippy` must accept it with no warning. A misspelt key or a misspelt rustc, Clippy or Cargo lint name fails. rustdoc lint names are not checked.
- Nothing is silent: zero blocks found, a fence the parser does not understand and a marker with no block all fail.
- Probes are samples that are not shipped. They back table rows that have no sample of their own in the skill.

| Check | Result |
| --- | --- |
| Everything, 2026-12-20, after the review fixes: 366 blocks, 171 must compile clean, 195 must fail as marked, 2 manifest samples, 0 skipped | Pass |
| `resources/` alone: 111 blocks, 57 must compile clean, 54 must fail as marked, 2 manifest samples | Pass |
| `probes/` alone: 255 blocks, 114 must compile clean, 141 must fail as marked | Pass |
| The checker fails on a broken PASS sample, a FAIL sample that compiles, a marker that names the wrong code, and a new lint warning | Confirmed on 2026-12-20, see [validation.md](../../reviews/rust-correctness/validation.md) |
| The checker fails on nine ways a sample or a marker could slip past it (a marker with trailing text, two unknown fence spellings, a misspelt toml marker, two markers on one block, prose between marker and block, a one-character fragment, an unmarked extra warning, `cfg(not(test))`) | Confirmed on 2026-12-20 after the rewrite, see [validation.md](../../reviews/rust-correctness/validation.md) |

On 2026-12-29 the PASS samples in `resources/` were also run, with assertions on their results. The checker only compiles them, and two that compiled clean were wrong at run time: see the [record](#review-record-2026-12-29).

Before the review fixes the same run counted 339 blocks (160 and 179). The difference is the probes and samples added for the review findings, less the two samples removed from toolchain-and-lints.md when its duplicate `#[allow]` to `#[expect]` pair was dropped in favour of the one in escape-hatches.md.

## Judgement and not verified

What rests on judgement, on a single run, or on a document that could not be confirmed. Five items in an earlier draft of this record were wrong or out of date. Each is corrected in place, with what is true and how it was checked.

### verification.md

Judgement (labelled in the file):

- The order of the loop.
- Project commands beat the defaults.
- Leave `edition` and `rust-version` alone unless asked.
- Run the gate before editing; do not fix failures that were already there; report them separately; a failure in an untouched file is a candidate, not proof.
- After three failed attempts at one error, stop patching and rethink the design.
- What to do when a tool call times out.
- No `cargo clean` and no `--release` unless the task needs them. The facts about what they do are from the Cargo Book. The rule is judgement, and matches the agent instruction files of the nushell and uv projects.
- The stub phrase list (`for now`, `simplified`, `in a real implementation`, ...).
- Added after review: on a large workspace the first gate run may cover only the crates you will touch.
- Added after review: which form of the gate is the default. The Clippy book recommends `build.warnings` from Cargo 1.97. Passing it as `--config "build.warnings='deny'"` on the command, and not as a config file, is this skill's choice.
- Added after review: "say so and ask" when a command would download a toolchain. No official page states it.

Not verified:

- The behaviour of `build.warnings` on a Cargo older than 1.97 (no such toolchain was installed). The file relies on the Cargo Book line "Respected as of 1.97". The oldest Cargo tried was 1.98.1, which honours the flag.
- Miri, cargo-semver-checks, cargo-deny, cargo-audit and cargo-nextest were not run. They are not installed, and nothing was installed for this work. Their rows rest on their own docs.
- The "Before the first edit" block and the rustup checks on macOS and Linux. They were run only in Git Bash. The diff sweep was run on Linux on 2026-12-29 (BusyBox awk, mawk, the BSD awk that macOS uses, dash, ash and bash 3.2, all with the same output). It was not run on a Mac.
- The automatic toolchain download was seen on rustup 1.29.4 on Windows only. The rustup book documents `RUSTUP_AUTO_INSTALL` and does not say that `rustup toolchain list` or `rustup component list --toolchain` can trigger it. Those two are observations.
- "Local Clippy newer than the one CI pins" as a common cause of failures that were already there is experience, not a measured claim.

### names-and-paths.md

Judgement:

- Never type a version number from memory, let `cargo add` choose.
- Widen visibility by the smallest step that compiles.
- Do not add `mod config;` to `main.rs` when the library already declares it.
- "Not when" for the `help:` line (a similar name is a guess) is judgement drawn from the runs for this file.
- "Do not edit files under `~/.cargo/registry`" is advice, not from an official page.
- Added after review: a new dependency needs the owner's agreement, and the three checks before proposing one (`cargo tree`, `[workspace.dependencies]`, `cargo info`).
- Added after review: "Do not shuffle arguments or add casts until it compiles" for a dependency call with the wrong arguments.

Not verified, or shown only by a run:

- Which release stopped emitting E0412. The error index only says it is no longer emitted; 1.98.1 and 1.100.1 both give E0425.
- The wording "perhaps two different versions of crate are being used", common in older material, could not be reproduced, and the string is not in the 1.100.1 compiler. The file describes the note that 1.100.1 prints.
- `cargo info` picking the locked version is observed, not documented. The page only says it selects by MSRV. With tokio locked at 1.53.4 it printed `version: 1.53.4 (latest 1.55.1)` (2026-12-29).
- Not sampled in the file or the probes: E0761, the multi-version note and feature-gated items (they need more than one file or crate). All are runs.
- `rustup doc --path` could not be run on the 1.100.1 toolchain because it has no `rust-docs` component, and nothing was installed for this work. It was run on stable 1.100.0.
- The `text` blocks are real output with paths shortened and gutter lines removed.
- The serde derive message was recorded once, with serde 1.0.230. serde is not in the checker project, so no block compiles it.

### traits-and-types.md

- Judgement: do not add a trait with one implementation or a generic parameter with one caller. M-DI-HIERARCHY is cited as related advice only. It does not say this, and it is written for library service types.
- Judgement: store `String` in structs and take `&str` in parameters.
- "Fix one end of the note chain, not the middle" and "the list of other types is not an instruction" are judgement about how to read the diagnostic.
- "Not when: the data stays on one thread, `Rc<RefCell<T>>` is correct and cheaper" rests on the `Arc` docs for `Rc` only. The `RefCell` half is judgement.
- Not verified: the release in which "dyn compatible" replaced "object safe". The Reference gives no version, and the release notes use "object safety" up to 1.80 and "dyn-compatibility" in 1.100. The file states only what the Reference says.
- Not sampled in the skill file, but compiled by the probe file: E0210, E0046, E0053, E0407, the two-closure E0308, the generic-derive E0599 and E0308, E0107, E0562.
- Not listed in the skill file: E0284 (`type annotations needed` for an associated type, seen for `s.parse().unwrap()`), E0271 (probe only), E0562 (probe only), E0204, E0195 (could not be reproduced: a lifetime mismatch between trait and impl printed an error with no code).
- The cost column of the generics table is from the Book and the Reference. No measurement was made.
- Added after review, judgement (labelled in the file): when a wildcard arm is right and when it is not.
- Added after review: the unsized E0277 was compiled for parameters only. The file says "most often as a parameter" and makes no claim about locals, return types or fields.

### ownership-and-lifetimes.md

Judgement (labelled in the file):

- The order of the fixes in each row of the lookup table.
- The whole "A clone is right when / is a smell when" table, and the review rule "question a clone that appeared only to silence a borrow error".
- "A struct owns its fields by default", with a lifetime parameter only for short-lived views.
- "`Box::leak` to get a `'static` reference is the same mistake with a leak added."
- "`Arc<Mutex<T>>` is right when state is truly shared and changed by several threads", and one owner plus a channel as the alternative; `&mut self` before a `RefCell` field.

Judgement (stated as Use when / Not when lines): when to use indices, scoped threads, by-value parameters and `PoisonError::into_inner`.

Not verified:

- "No study measures how often agents add a needless clone" rests on the research done before the skill was written; no study was found.
- Lock ordering, deadlock on a second `lock()` and `RwLock` waiter priority are from the std docs. Nothing was run for them, except the edition 2021 `RwLock` deadlock listed under edition-2024.md.

### errors-and-panics.md

Judgement (labelled in the file):

- Do not put `anyhow::Error` or `Box<dyn Error>` in a library's public API. It rests on C-GOOD-ERR and the anyhow README, but neither states it as a ban.
- Added after review: the one `unwrap` wording (no `unwrap` outside tests and cases proven infallible with the reason written down). The Book allows more, in examples and prototypes. The narrower rule follows from the baseline lint, which was run: it fires on `examples/`.
- A deliberate discard is fine with a comment; logging and carrying on is fine only when the caller could do nothing more.
- `indexing_slicing`, `string_slice` and `arithmetic_side_effects` are noisy on ordinary code and fit a module that parses untrusted input.

Judgement (not labelled word for word): the Use when / Not when lines for `expect` and for anyhow; the table row "A fallback is the right answer, not a way to hide a failure"; the checklist line "no conversion flattens an error to a `String`".

Not verified:

- The cause line in the anyhow output is the Windows message from one run. On Linux and macOS the OS text is `No such file or directory (os error 2)` (that is the text anyhow's docs show). It was not run there.
- `#[non_exhaustive]` forcing a wildcard arm outside the defining crate has no probe, because one crate cannot show it. It was run with two scratch crates on 2026-12-29 (E0004).

### escape-hatches.md

- Judgement: the order of the ranking table, and its "Least bad when" and "Reach for first" columns.
- Judgement: "Use when" and "Not when" for `#[expect]` (lint wrong for this item versus lint right and the fix is work).
- Judgement: before a float to integer `as`, check `is_finite` and the range and say the saturation is meant.
- Judgement: "a task is not finished while a `todo!`, an `unimplemented!` or a placeholder body remains in the diff, unless the user asked for a stub", and the list of placeholder shapes no lint finds.
- Judgement: when `unsafe` is legitimate (FFI, a primitive safe Rust cannot express, a measured hot path) and that it is not a fix for a borrow, lifetime, `Send` or type error.
- Judgement: a `SAFETY` comment must name the precondition and the line that checks it.
- Judgement: run Miri only if it is already installed (judgement, not from a page).
- Not verified: Miri behaviour. Miri is not installed on the test machine, so every Miri statement rests on its README and the Book.
- Not verified: the search command on macOS. `git grep --untracked -nE` was run in Git Bash and, on 2026-12-29, on Alpine Linux with the same hits. The diff form moved to verification.md.
- Added after review, judgement (labelled in the file): the "Do" and "Do not" columns of "Warnings your own change caused", and when a `_` prefix is right.
- E0793, `clippy::let_underscore_must_use` and `clippy::unused_result_ok` have no marker in the skill file. The probe file compiles them.
- `clippy::ignore_without_reason` (pedantic, allow, added 1.88) exists and is not named in the file or the probe. It is left out by choice, not because it could not be proven: the checker compiles every sample as a test, so `#[cfg(test)]` modules and the bodies of `#[test]` functions are type-checked and linted. An earlier draft of this record said the checker does not compile `#[cfg(test)]` code; that was wrong.
- The CRUST-Bench sentence is the one benchmark citation outside verification.md and names-and-paths.md. It is in this file because the finding is about `unsafe`. The file says "It tested earlier models" and gives no date. The three papers tested models from 2024 to mid 2025 (CRUST-Bench includes Claude Opus 4, Rust-SWE-bench includes o4-mini and Qwen3), and verification.md and names-and-paths.md say so.

### async.md

- Judgement: `mpsc::unbounded_channel()` should not be the default.
- Judgement: for a callback whose future is spawned, keep `Fn() -> Fut` with a `Send` bound on `Fut` in place of `AsyncFn`.
- Judgement: the checklist line that a `JoinHandle` is awaited, kept in a `JoinSet`, or dropped on purpose.
- Judgement: the fixes in the spawn error table (owned copy, `Arc` clone, `async move`). Each one was compiled, none comes from an official page.
- The two prose fixes in "Async closures and recursion" and E0405 for `Future` in edition 2021 have no marker in the skill file. The probe file compiles them. The panic text of `block_on` is a runtime result and is a run.
- `trait_variant::make` 0.1.3 and `#[async_trait]` 0.1.95 are not in the checker project. Both were compiled and run in a scratch crate on 2026-12-29: the `Send` variant was spawned, the local one held an `Rc` across an `.await`, and `Box<dyn Trait>` worked with async-trait.
- Whether a later Rust will accept `drop(guard)` for the Send check is not known. Nightly 1.102 still refuses it. The file says "on 1.100".
- Not verified: behaviour on runtimes other than Tokio.
- Older material gives E0277 for the Send error. On 1.100.1 it carries no error code in any shape tried, so the file uses the quoted message.
- Older material lists `drop` as a fix for a guard held across an `.await`. It does not compile on 1.100.1 in a spawned task, and Tokio's tutorial says to use a scope, so the file says a block, not `drop`.

### edition-2024.md

Judgement (labelled in the file):

- Do not change `edition` unless the user asks.
- Fix the 2021 warnings that announce a 2024 error when you touch that code.
- Check the silent changes by hand in moved code.
- Do not migrate the edition while fixing something else (the "Not when" line).
- Added after review: ask before `cargo update`, and do not pass `--allow-dirty` to get past the refusal of `cargo fix`. The Guide lists `cargo update` as step 1 with no such condition.

Judgement, not labelled:

- "Bind the value to a local so the order is written out" as the answer to tail expression drop order. The Guide gives that fix for the compile error case only.
- The SAFETY comments in the PASS sample state conditions the sample cannot prove.
- The checklist wording.

Not verified:

- "Rust 1.82 or later" for the PASS sample was not compiled on 1.82 (not installed). It rests on the 1.82.0 release notes.
- The newer name of rand's `gen` method. Left out.
- `CommandExt::before_exec` is Unix only, so the probe file (checked on Windows and Linux) has no block for it. The std source at tag 1.101.0 marks it `rustc_deprecated_safe_2024`, which is what makes it unsafe on 2024.
- `&Some(&n)` in a `match` where every arm starts with `&` trips `clippy::match_ref_pats`. The table cell now also offers matching on `*slot`.

### std-replacements.md

Judgement (labelled in the file):

- With no `rust-version`, use the replacement and report the version it needs.
- Raising `rust-version` is the user's decision.
- Do not swap a dependency as a side effect. Propose it. Prefer std in new code.
- Do not hand-roll a runtime, serialization, regex or random numbers.
- The "Use instead" column of the "Still unstable" table.

Not verified:

- The "Since" versions were read from the release notes. On 2026-12-29 the 52 that belong to a std function, method or type were also read out of std itself: `clippy::incompatible_msrv` with `msrv = "1.0.0"` prints each one's stable-since version, and all 52 agree. No toolchain older than 1.98.1 was used.
- The third-party items in the "Old habit" cells were confirmed to exist on docs.rs. None was compiled, because the checker has none of those crates.
- cargo-machete and cargo-udeps were not installed or run. The comparison rests on their READMEs and on Cargo's lint documentation.
- `async fn` in traits conditions: one line only, async.md owns them.
- `cargo publish --workspace` was run with `--dry-run` only.
- `build.warnings = "deny"` fails the run on Cargo's own unused dependency warning. Two runs on 1.100.1 on a crate with an unused `anyhow` and no other warning exited 101 (`cargo check --config 'build.warnings="deny"'` and `CARGO_BUILD_WARNINGS=deny cargo clippy --all-targets`). An earlier draft of this record said the Cargo lint warning "stayed a warning"; that was wrong. The resource file never said so. It says "only warnings that are lints", which is right, because `unused_dependencies` is a Cargo lint.
- No official page lists "what std does not cover". The bullets rest on the Book's runtime sentence, the std module index and the E0658 runs.
- "Unstable on 1.101": the block under "Still unstable" and its probes give E0658 on 1.101.0 in CI. The three bullets after the table were run on 1.100.1 only, apart from `allocator_ext`, which has a probe.

### toolchain-and-lints.md

Judgement (labelled in the file):

- The baseline itself: which seven lints, the `warn` level, and the `clippy.toml` key.
- The "A justified exception" column of the baseline table.
- When to add the baseline: propose it and wait, keep an existing policy.
- The "Noise" column of the optional-extras table.
- Do not write `#![deny(warnings)]` in source. No official page states it. A web search found only the community "Rust Design Patterns" book. The mechanism (the `warnings` group covers whatever warns in the running compiler) is from the rustc book.
- rustfmt: format only what you touched when the repository was not formatted. After the review the file says how: `rustfmt` on files you created, and hunks from `cargo fmt --check` applied by hand.
- All five rows of "What not to do". The fifth, on `#![deny(warnings)]`, moved there when the "Denying warnings" section was folded into verification.md.
- In "Read the project first": "it is the wrong fix for this crate" and "do not use `+toolchain` to get around a pinned toolchain" follow from the rule, which is this skill's.
- Workspace table: "report it" for a missing resolver in an existing virtual workspace.

Not verified, or verified only in part:

- Resolver 3 picking an older dependency version for a low `rust-version` was run: once for names-and-paths.md (tokio 1.53.4 locked under `rust-version = "1.75"`) and once for edition-2024.md and std-replacements.md (tokio 1.47.5 locked under `rust-version = "1.70"`). On 2026-12-20 `cargo add tokio` was run again in a crate with `rust-version = "1.75"` on resolver 2: it wrote the 1.53.4 requirement and the lock took 1.54.2, as the file says. The runs are in [validation.md](../../reviews/rust-correctness/validation.md). An earlier draft of this record said the claim was not run; that was wrong.
- "Cargo did not rerun Clippy after an edit to `clippy.toml`" is observed on Windows with cargo 1.100.1 and with nightly. No official page describes it.
- `default-features = false` on an inherited workspace dependency (edition 2024, Rust 1.99, per the Workspaces page and the 1.99 changelog) is left out of the file. It was run for edition-2024.md, which owns it.
- `clippy-driver -W help` on 0.1.100 lists a `clippy::default` group and no `clippy::all`, while `#![warn(clippy::all)]` still works and the Clippy book still names `clippy::all`. The file follows the book, and after the review it names both. `#![allow(clippy::default)]` and `#![allow(clippy::all)]` were each run and each silenced a default lint with no warning.

### testing.md

Judgement (labelled in the file):

- `--test-threads=1` is for diagnosis, not a fix.
- Never delete, ignore or weaken a failing test to get a green run, unless the task changes the behaviour the test pins down, and then say which test changed and why. The same for doc tests moved to `ignore` or `no_run`.

Advice without a label, resting on the pages above plus common practice:

- Move logic into `src/lib.rs` for a binary crate (the Book recommends it).
- A directory per test under `std::env::temp_dir()`, pass values in instead of reading globals.
- Without the Clippy key, return `Result` and use `?` instead of adding `#[allow]` per test.

Not verified:

- `assert_matches!` on a toolchain older than 1.96 (none installed; the version comes from the std docs and the release notes).
- Whether `--no-capture` existed before 1.88. The file only says the old spelling was `--nocapture` before 1.88, which is safe either way.
- The nextest sentence (one process per test) rests on nextest's own docs. nextest is not installed.
- No sample in testing.md is skipped. No block in the skill carries a skip marker, and the checker reports 10 blocks for this file. An earlier draft of this record listed the "Where tests live" sample as skipped; that was wrong.

## Evidence about agents

Three benchmark papers are cited.

- [Rust-SWE-bench](https://arxiv.org/html/2602.22764v1) is cited in verification.md ("What is measured and what is judgement") and in names-and-paths.md ("Error codes"): 500 tasks from 34 repositories, 43.7% of compile errors from repository-wide code organisation, 32.6% from type and trait rules, and a 42% drop in one agent's resolution rate with reproduction turned off.
- [RustEvo2](https://arxiv.org/html/2503.16922v1) is cited in verification.md: 588 API changes, and for APIs after a model's cutoff an average of 34.9% with no API information, 48.4% with retrieval and 57.7% with the information supplied.
- [CRUST-Bench](https://arxiv.org/html/2504.15254v3) is cited in verification.md (13 to 22% in one shot, 32 to 48% with a repair loop, placeholders left behind) and in escape-hatches.md ("What unsafe permits": `unsafe` was rare when the prompt said to avoid it).
- Limits: all three measure whether code compiles and passes tests, on models from 2024 to mid 2025. They cannot see code that compiles and is poor. This is the wording in verification.md ("All tested models from 2024 to mid 2025") and in names-and-paths.md ("it tested models from 2024 to mid 2025").
- Rust-SWE-bench counted errors hit during the task, not errors in the final patch, and does not define the denominator of its per-code rates.
- No study was found that measures how often agents add needless clones, unwraps or `Arc<Mutex<_>>`. Advice on those is labelled judgement in the files.
- The skill's own with-and-without-skill tasks in [tasks.md](../../reviews/rust-correctness/tasks.md) have not been run.

## Prior art and what was not taken

Other Rust skills were read for ideas. None was used as a source for a claim.

Read: leonardomso/rust-skills, actionbook/rust-skills, apollographql/skills rust-best-practices, thrashr888 rust-best-practices, Jeffallan rust-engineer, the community ms-rust skill over Microsoft's guidelines, BadBeta's rust-phase-skills, and affaan-m/ECC rust-patterns.

| Ideas kept | Not taken |
| --- | --- |
| Compile-checked samples | Hooks and pre-approved tools |
| An error code leading to a design question | Domain packs |
| A short entry file with exact commands | A restated API design catalogue |
| A load-when table | Compliance stamps |
| | `rustdoc --test` as the checker. On stable it does not check the error code of a `compile_fail` block and runs no lints. |

## Overlap

- Rust's own silent-failure mechanics (`unwrap`, `let _ =`, `.ok()`) are here. Language-neutral silent-failure review is `gotchas`.
- Naming and magic numbers are `code-readability`.
- WGSL and browser WebGPU are `webgpu`.
- Hooks, permissions and AGENTS.md are `repo-agent-setup`.
- Prompt injection and agent tools are `llm-agent-security`.
- Security review of a Rust web API has no owner yet. `api-security` is Next.js only.

## Review record, 2026-12-20

First version. Every file is new, so every disposition is ADD.

| File | Disposition | Checked against |
| --- | --- | --- |
| SKILL.md | ADD | Its procedure and symptom table point to the resources below, which carry the sources. It has no `rust` block of its own. |
| verification.md | ADD | The Cargo Book command and reference pages, the rustc book (JSON output), the Clippy book, the three benchmark papers, and runs on 1.100.1. 2 blocks pass the checker. |
| names-and-paths.md | ADD | The error index, the Cargo Book (resolver, `cargo add`, `cargo info`, `cargo tree`), the Reference (modules, paths, visibility), docs.rs `llms.txt`, and the Rust-SWE-bench paper. 11 blocks and 21 probe blocks pass the checker. |
| traits-and-types.md | ADD | The Reference (traits, coercions, `impl Trait`, implementations, derive), the std trait pages, the Book, and the API Guidelines checklist. 12 blocks and 41 probe blocks pass the checker. |
| ownership-and-lifetimes.md | ADD | The error index page for each code, the Book, the Reference (lifetime elision), and the std docs for `mem`, `cell`, `rc` and `sync`. 20 blocks and 26 probe blocks pass the checker. |
| errors-and-panics.md | ADD | The std `error` docs, the Book, the Reference, the API Guidelines, and the thiserror 2.0.21 and anyhow 1.0.105 docs. 12 blocks and 13 probe blocks pass the checker. |
| escape-hatches.md | ADD | The Reference (casts, diagnostics, unsafety, undefined behaviour), the Book, the std docs, the Clippy lint list, and the Miri README. 12 blocks and 29 probe blocks pass the checker. |
| async.md | ADD | The Tokio 1.54.2 and tokio-util 0.7.20 docs, the Tokio tutorial, the Rust Blog posts on async fn in traits and 1.85.0, and the Reference. 14 blocks and 35 probe blocks pass the checker. |
| edition-2024.md | ADD | The Edition Guide chapter for each change, and the release notes. 7 blocks and 41 probe blocks pass the checker. |
| std-replacements.md | ADD | The release notes for each "Since" version, the std docs, the Cargo Book and the Cargo changelog. 5 blocks and 23 probe blocks pass the checker. |
| toolchain-and-lints.md | ADD | The Cargo Book (manifest, workspaces, features, lints, config), the rustc book (lint levels), the Clippy book and lint list, and the rustup book. 5 blocks and 2 manifest samples pass the checker. |
| testing.md | ADD | The Book (chapter 11), the rustdoc book (documentation tests), the rustc book (tests), the Reference (testing attributes), and the Tokio `test` docs. 10 blocks pass the checker. |

The block counts in the table above are the ones from before the review.

The skill was reviewed twice on 2026-12-20: once for content against the pinned toolchain and the primary sources, once for the checks by trying to break them. Each finding was applied or is listed below.

After review:

| File | Disposition | What changed, and what it was checked against |
| --- | --- | --- |
| SKILL.md | REVISE | Description regrouped (E0599 with the unresolved names), nine-step procedure with the conditional checks and the new gate form, diagram, eleven new or changed symptom rows, checklist. Checked against the resources it points to, `check-frontmatter.mjs` (1021 characters) and `check-structure.mjs`. |
| README.md | REVISE | Coverage rows brought in line with the changed headings, and three overclaims removed. Checked against `check-structure.mjs`. |
| verification.md | REVISE | One rule for denying warnings, one diff sweep that sees uncommitted and untracked work and prints the file, safe rustup checks, the routing table, the `cargo metadata` line, the size condition on the first gate run. Checked against the Clippy book, the rustup book and runs on 1.100.1 and 1.98.1. 2 blocks pass the checker. |
| names-and-paths.md | REVISE | Rows for wrong arguments to a dependency call and for a derive macro behind a feature, conditions on adding a dependency, the `cargo add` output from a fresh run. Checked against the `cargo add` page and runs with tokio 1.54.2 and serde 1.0.230. 11 blocks and 23 probe blocks pass the checker. |
| traits-and-types.md | REVISE | New section "Exhaustive matches", rows for E0004 and the unsized E0277. Checked against the E0004 page, the Reference and `clippy-driver -W help`. 14 blocks and 45 probe blocks pass the checker. |
| ownership-and-lifetimes.md | REVISE | The `for` loop move in the E0382 pair, `lifetime may not live long enough`, the condition on borrowing two fields. Checked by the compiler: 20 blocks and 33 probe blocks pass the checker. |
| errors-and-panics.md | REVISE | One `unwrap` wording for the whole skill, a table of the `?` messages. Checked against the Book and a baseline Clippy run on a crate with an example. 12 blocks and 17 probe blocks pass the checker. |
| escape-hatches.md | REVISE | New section "Warnings your own change caused", "Finding them" reduced to a whole-tree `git grep`, the `unwrap` row, the 1.81 condition on `#[expect]`. Checked against the rustc lint listing, the git-grep page and a run on a scratch repository. 12 blocks and 32 probe blocks pass the checker. |
| async.md | REVISE | Rows for E0728 and `is not a future`. Checked by the compiler: 14 blocks and 39 probe blocks pass the checker. |
| edition-2024.md | REVISE | Conditions on the migration steps (`cargo update`, the dirty tree). Checked against the Edition Guide and a `cargo fix --edition` run. 7 blocks and 41 probe blocks pass the checker. |
| std-replacements.md | REVISE | The E0015 sample with the 1.80 gate, the `rust-version` condition on Cargo's lints, the `build.warnings` row. Checked against the Cargo Book lints page and runs on 1.100.1. 6 blocks and 25 probe blocks pass the checker. |
| toolchain-and-lints.md | REVISE | Two duplicate sections folded into links, the `rust-version` condition on Cargo's lints, the `incompatible_msrv` caveat, a rustfmt method that works on stable, both names of the default Clippy group. Checked against the Cargo Book lints page, the rustfmt configuration page and runs on 1.100.1. 3 blocks and 2 manifest samples pass the checker. |
| testing.md | REVISE | The nextest note, and one long paragraph split into a list. Checked against nextest's own docs. 10 blocks pass the checker. |
| Seven of the eight probe files | REVISE | 26 blocks added: under "Rows added after review" in six files, and beside the E0015 row in probes/std-replacements.md. probes/edition-2024.md did not change. All 255 probe blocks pass the checker. |
| tasks.md | REVISE | The T5 fixture, T7 no longer accepts `drop` as a fix (it does not compile on 1.100.1), T8 scoring, three new tasks. The tasks have not been run. |
| check-rust-snippets.mjs | REVISE | Rewritten after the review of the checks: every diagnostic in a marked block must be listed, markers must sit on one line directly above a block, unknown fence spellings and unknown toml markers fail, fragments need 12 characters, `cfg(not(test))` is rejected, manifest samples start from the samples lockfile. Checked by nine planted attacks and a control, in [validation.md](../../reviews/rust-correctness/validation.md). |
| check-structure.mjs | REVISE | It now checks heading anchors, that each contents list matches its headings, the resource and skill counts, and that the toolchain version agrees across the files that name it. An inline triple backtick no longer hides the rest of a file from the link check. Checked by six planted breaks, in [validation.md](../../reviews/rust-correctness/validation.md). |
| The CI job in `.github/workflows/validate.yml` | REVISE | It runs both checkers on the pinned toolchain, and its toolchain version is one of the values the structure check compares. First run on `ubuntu-latest` on 2026-12-20: both checkers passed with the same counts as on Windows. |

## Review record, 2026-12-29

A deep check: every claim that a run or a primary source can settle, not a reread. Rust 1.101.0, Tokio 1.55 and thiserror 2.0.22 to 2.0.27 came out after the first check. The runs are in [validation.md](../../reviews/rust-correctness/validation.md#deep-check-2026-12-29).

| File | What changed | Why, and the source |
| --- | --- | --- |
| std-replacements.md | `through_pipe` writes from its own thread, and the reader moves into the scope | The old PASS sample hung on any message longer than the pipe holds (4096 bytes on Windows). The first fix still hung when the read failed, because the open reader kept the writer waiting (found in review). [std::io::pipe](https://doc.rust-lang.org/stable/std/io/fn.pipe.html), and a run |
| std-replacements.md | `append_line` says how to open the file, and the `File::lock` row names the Windows limit | Without append mode a second writer overwrote the first one's line, with the lock held. [File::lock](https://doc.rust-lang.org/stable/std/fs/struct.File.html#method.lock), and a run |
| std-replacements.md | The `manual_is_multiple_of` sample divides by a variable, and the row says why | Clippy 0.1.101 no longer reports a literal divisor, so `n % 2 == 0` stopped firing. The lint's source at tags 1.100.1 and 1.101.0, and a nightly run |
| std-replacements.md | A catch on the `DropGuard` row | `let _ = DropGuard::new(..)` runs the cleanup at once. 1.100.1 is silent, 1.101.0 denies it. Release notes, and a run |
| verification.md | The stub sweep passes `--no-ext-diff`, `--no-textconv`, `--text`, `--no-color` and fixed prefixes, runs from the repository root, counts context lines, and does not quote paths | With `diff.external`, `color.ui=always`, a `textconv` driver or a `-diff` attribute it printed nothing, which reads as a clean diff. From a subfolder it missed untracked files elsewhere, and tracked ones too with `diff.relative`. `diff.interHunkContext` and `GIT_DIFF_OPTS` shifted its line numbers. It skipped an untracked file with a non-ASCII name. Runs |
| escape-hatches.md | The `git grep` line searches from the repository root | From a subfolder it searched only that folder: 1 hit of 6. A run |
| verification.md | `cargo --color never --list` | With `CARGO_TERM_COLOR=always` the anchored `grep` matched nothing, so an installed tool looked missing. A run |
| SKILL.md, verification.md | `--workspace` does not go on `cargo fmt` | `cargo fmt --workspace` is `error: unexpected argument`. A run |
| toolchain-and-lints.md | The priority sample uses `missing_errors_doc` | `module_name_repetitions` is in `restriction`, not `pedantic`, so allowing it did nothing. `clippy-driver -W help`, and a run |
| toolchain-and-lints.md, testing.md | What `allow-unwrap-in-tests` covers under `tests/` | Only from Clippy 0.1.100, and only in a package at the workspace root. The file said it covered them, from one run on a single package. [Pull request 16786](https://github.com/rust-lang/rust-clippy/pull/16786), and runs on 1.98.1, 1.100.1 and nightly |
| names-and-paths.md | The dependency cooldown, `registry.global-min-publish-age` | New in Cargo 1.100. The `help:` offers to switch it off, and this file tells an agent to follow `help:` lines. The Cargo Book, and a run |
| errors-and-panics.md | The division row names `MIN / -1` | It panics in a release build too. The Reference, and a run |
| SKILL.md, README.md, std-replacements.md, marketplace.json | Current stable is 1.101 | 1.101.0 is out. Its notes were read, and nothing else in them changes what this skill says. The samples are compiled on 1.101.0 in CI |

Checked and right, so not changed: 270 source links plus the other links in the skill (303 addresses, every one answers 200 and every anchor exists), every sentence quoted from a page, the 52 std versions, the language and Cargo versions, the group and level of every lint named apart from the one above, the Clippy counts, the figures from the three papers, and the cancel safety table.

Could not check: the command runs quoted "on 1.100.1" again on 1.101.0, `build.warnings` on a Cargo older than 1.97, the 1.82 floor of the edition sample, Miri, cargo-semver-checks, cargo-deny, cargo-audit, cargo-nextest, cargo-machete, cargo-udeps, and anything on a Mac. None of these is installed, and nothing was installed for this check.
