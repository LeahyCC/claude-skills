# Names and paths

The compiler cannot find a name, or the code calls an API that the locked version of a crate does not have. This file maps each error to its usual cause and gives the procedure for reading what a crate really exports. Type and trait errors are in [traits-and-types.md](./traits-and-types.md).

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Error codes
- Take the compiler's suggestion
- Read the API, do not guess it
- Adding a dependency
- Features that hide items
- Modules and paths
- Macros, binaries and libraries
- std paths that are invented or outdated
- Checklist

## Error codes

Rust-SWE-bench (500 issues from 34 repositories) attributes 43.7% of the compile errors its agents hit to naming, scoping and path resolution, and 32.6% to type and trait rules. Its most common codes were E0599, E0433, E0432, E0425, E0308 and E0277. Caveat: it tested models from 2024 to mid 2025, and it counts errors hit during the task, not errors in the final patch. `rustc --explain E0433` prints the full text for a code.

| Code or message | Usual cause for an agent | Fix |
| --- | --- | --- |
| E0432 `unresolved import` | The `use` path is wrong: the item was renamed, moved, is not in this version, is behind a feature that is off, or its module was never declared with `mod` | Read the real path (see below). Look for a `configured out` note. |
| E0433 `cannot find ... in this scope`, `could not find x in y` | The same causes, in an expression. `use of undeclared type`: a `use` is missing. `use of unresolved module or unlinked crate`: the crate is not in `Cargo.toml`, or the path needs `crate::` | Apply the `help:` line. A missing crate is a new dependency, not a typo fix: see [Adding a dependency](#adding-a-dependency). |
| E0425 `cannot find value`, `function` or `type` | The name is not defined or not imported. On 1.100.1 an unknown type is E0425 too. E0412, its old code, is marked as no longer emitted | Import it, or fix the spelling |
| E0405 `cannot find trait` | A trait in a bound or an `impl` has no `use` | Import the trait |
| `cannot find macro`, `cannot find derive macro` (no code) | The macro is not imported, is defined later in the file, or (a derive from a dependency) sits behind a feature that is off | See [Macros](#macros-binaries-and-libraries) and [Features that hide items](#features-that-hide-items) |
| E0599 `no method named`, with `items from traits can only be used if the trait is in scope` | The method is real. Its trait is not imported | Add the `use` from the `help:` line |
| E0599 `no method named`, no trait note | The method does not exist on this type in this version: invented, renamed, or the value has another type than assumed | Read the type's docs for the locked version |
| E0061 `this function takes 1 argument but 0 arguments were supplied`, or E0308 or E0277 on an argument of a dependency call | The signature in the locked version is not the one you remember: another type, count or order. A generic parameter turns a wrong argument into E0277 (`Duration is not a future`) | Read the signature ([Read the API](#read-the-api-do-not-guess-it)). Do not shuffle arguments or add casts until it compiles |
| E0603 `is private` | The item exists and is not `pub` for this crate. In a dependency: an internal module, or a module whose feature is off | Use the public re-export. Do not edit files under `~/.cargo/registry`. |
| E0624 `method is private`, E0616 `field is private` | Reaching past the public API of a type | Use the constructor or getter. In your own crate, `pub(crate)` |
| E0583 `file not found for module`, E0761 `found at both` | `mod foo;` with no `foo.rs` or `foo/mod.rs`, or with both | Create the file or delete the `mod` line. Delete the duplicate. |
| E0658 `use of unstable library feature` | The API is nightly only | Use a stable one. See [std-replacements.md](./std-replacements.md) |
| E0308 or E0277 with `there are multiple different versions of crate x in the dependency graph` | Two versions of one crate are linked. Their types share a name and are different types | `cargo tree -d`, then make both sides use one version |

The last row was reproduced on 1.100.1 with `rand` 0.8 next to `rand_core` 0.9 (E0308) and `rand` 0.9 next to `rand_core` 0.6 (E0277). Fix it by naming the type through the crate that hands it to you (`rand::rngs::OsRng`), or by changing your version requirement to match. E0761 and the multi-version note need more than one file or crate, so they have no sample here.

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), [Dependency Resolution, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/resolver.html), [Rust-SWE-bench paper](https://arxiv.org/html/2602.22764v1)

## Take the compiler's suggestion

When the name exists somewhere the compiler can see, it prints the import. Apply it before trying anything else.

```text
help: consider importing this struct
1 + use std::collections::HashMap;
```

FAIL. Nothing is imported: E0405 for `Display`, E0425 for the `HashMap` type, E0433 for `HashMap::new`. Each carries a `help:` line:

<!-- rust-expect: E0405, E0425, E0433 -->
```rust
fn positions(items: &[impl Display]) -> HashMap<String, usize> {
    let mut seen = HashMap::new();
    seen.extend(items.iter().enumerate().map(|(i, item)| (item.to_string(), i)));
    seen
}
```

PASS. The two `use` lines the compiler printed, and nothing else:

```rust
use std::collections::HashMap;
use std::fmt::Display;

fn positions(items: &[impl Display]) -> HashMap<String, usize> {
    let mut seen = HashMap::new();
    seen.extend(items.iter().enumerate().map(|(i, item)| (item.to_string(), i)));
    seen
}
```

FAIL. `write!` into a `String` is a trait method, and the trait is not in scope (E0599). The `help:` names it:

<!-- rust-expect: E0599 -->
```rust
fn render(name: &str) -> String {
    let mut out = String::new();
    write!(out, "hello {name}").expect("writing to a String cannot fail");
    out
}
```

PASS. `help: trait Write which provides write_fmt is implemented but not in scope` comes with the line to add:

```rust
use std::fmt::Write;

fn render(name: &str) -> String {
    let mut out = String::new();
    write!(out, "hello {name}").expect("writing to a String cannot fail");
    out
}
```

Not when: the `help:` offers a name that is only similar (`read_to_end` for `read_to_string`), or another crate's item with the same name (`std::sync::mpsc` for `tokio::sync::mpsc`). A similar name is a guess. Check it. No `help:` line means the compiler knows no such item. Stop trying spellings and read the API.

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html)

## Read the API, do not guess it

Use when: a call into a dependency fails with E0432, E0433, E0425 or E0599, its arguments fail with E0061, E0308 or E0277, or you are about to write a call to a crate from memory.

```bash
cargo tree -i tokio                    # 1. the locked version, and who depends on it
cargo metadata --format-version 1 | tr ',' '\n' | grep '"manifest_path"' | grep 'tokio-'   # 2. its source
grep -rn "pub fn sleep" ~/.cargo/registry/src/*/tokio-1.54.2/src/                         # 2. read it
cargo doc -p tokio --no-deps           # 3. local docs: target/doc/tokio/index.html
rustup doc --path std::sync::LazyLock  # 5. the std page on disk
```

```text
~/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f/tokio-1.54.2/src/time/sleep.rs:123:pub fn sleep(duration: Duration) -> Sleep {
```

1. The version in `Cargo.lock` is the one that compiles, not the one you remember.
2. The source on disk is the most reliable answer. `cargo metadata` gives each package's `manifest_path`. When the crate ships `examples/` or `tests/`, they show real calls.
3. Local docs are built with the features your project enables, so an item missing from them is an item you cannot name yet. `all.html` lists every item.
4. docs.rs for that exact version: `https://docs.rs/<crate>/<version>/<lib_name>/`, where `<lib_name>` is the crate name with `-` turned into `_`. It also serves rustdoc JSON at `https://docs.rs/crate/<crate>/<version>/json` (zstd, or `/json.gz`). This comes from docs.rs's own `llms.txt`. Not when: the URL says `latest` and the lock holds an older version.
5. std docs match the toolchain. `rustup doc --path` needs the `rust-docs` component. A minimal toolchain answers `error: unable to view documentation which is not installed`. Then read `https://doc.rust-lang.org/<version>/std/`, with the version from `rustc --version`.

Source: [cargo tree](https://doc.rust-lang.org/stable/cargo/commands/cargo-tree.html), [cargo metadata](https://doc.rust-lang.org/stable/cargo/commands/cargo-metadata.html), [Cargo Home](https://doc.rust-lang.org/stable/cargo/guide/cargo-home.html), [cargo doc](https://doc.rust-lang.org/stable/cargo/commands/cargo-doc.html), [docs.rs llms.txt](https://docs.rs/llms.txt)

## Adding a dependency

Use when: the task needs a crate the project does not have, and the user asked for it or agreed to it.
Not when: an unresolved name is the only reason. A new dependency changes `Cargo.toml` and `Cargo.lock`, so it is the owner's call. Judgement: first check that the crate is not already there under another name or behind a feature (`cargo tree`), that `[workspace.dependencies]` does not already hold it (then the member only needs `name.workspace = true`), and with `cargo info` that the name is the real crate and not one you recalled wrongly. Then propose it.

Judgement: never type a version number from memory. The registry has moved on since the model was trained. Let `cargo add` choose.

```bash
cargo info tokio                       # version, rust-version, features, docs link (since 1.82)
cargo add tokio --features time,sync   # also --dev, --build, --no-default-features, --dry-run
```

`cargo add` writes the latest version that fits the package's `rust-version` (since 1.79), and says so when that is not the newest:

```text
warning: ignoring tokio@1.54.2 (which requires rustc 1.85) to maintain ledger's rust-version of 1.75
      Adding tokio v1.53.4 to dependencies
```

The lockfile is a separate step. Resolver 3 (the default in edition 2024, needs Cargo 1.84) prefers versions that fit `rust-version`. With resolver 2 the same project locked `tokio` 1.54.2 under the `"1.53.4"` requirement. Run `cargo tree` after adding. Use `cargo add <crate>@<requirement>` only when the project or the user names the version line.

A project can also set a cooldown: `registry.global-min-publish-age` in `.cargo/config.toml` (since 1.100). `cargo add` then picks an older version, and only the lock line says why (`available: v1.55.1, published 40 hours ago`). Asking for the newer one fails with `version 1.55.1 is too new`. The `help:` offers `CARGO_RESOLVER_INCOMPATIBLE_PUBLISH_AGE=allow`. Judgement: do not use it. The wait is there to keep a freshly published bad release out. Take the older version, or ask.

Source: [cargo add](https://doc.rust-lang.org/stable/cargo/commands/cargo-add.html), [cargo info](https://doc.rust-lang.org/stable/cargo/commands/cargo-info.html), [Rust Version, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html), [Dependency Resolution, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/resolver.html), [Configuration, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/config.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## Features that hide items

An item behind a Cargo feature that is off does not exist in your build. The error looks like a wrong name. `tokio` with no features, on 1.100.1:

```text
error[E0432]: unresolved import `tokio::time`
2 | use tokio::time::sleep;
  |            ^^^^ could not find `time` in `tokio`
note: found an item that was configured out
604 |             #[cfg(feature = "time")]
    |                   ---------------- the item is gated behind the `time` feature
```

The note is not always there. In the same build `#[tokio::main]` gave a bare E0433 (`could not find main in tokio`), and `tokio::sync::mpsc` gave E0603 (`module sync is private`) next to its E0433.

A derive macro behind a feature gives no note either. `serde = "1"` with `#[derive(Serialize)]`, recorded on 1.100.1 with serde 1.0.230:

```text
error: cannot find derive macro `Serialize` in this scope
note: `Serialize` is a trait, not a derive macro
    = help: consider implementing `Serialize` for your type manually
```

Do not take that `help:`. The derive is behind serde's `derive` feature, and `cargo add serde --features derive` fixed the build.

| Question | How to answer it |
| --- | --- |
| Is the item behind a feature? | The `configured out` note. Its docs.rs page says `Available on crate feature time only`. `cargo info <crate>` lists the features. |
| Which features are on, and which crate asked for them? | `cargo tree -e features -i <crate>` |
| How do I turn one on? | `cargo add <crate> --features <name>` |

Cargo builds a dependency with the union of the features every dependent asks for. An item can resolve only because another crate enabled its feature. Enable what your crate uses in your own `Cargo.toml`. Items gated on the target give the same note. `use std::os::unix::fs::PermissionsExt;` is E0433 on Windows.

Source: [Features, The Cargo Book](https://doc.rust-lang.org/stable/cargo/reference/features.html), [cargo tree](https://doc.rust-lang.org/stable/cargo/commands/cargo-tree.html)

## Modules and paths

| Path starts with | Resolves from |
| --- | --- |
| `crate::` | The root of the current crate (`lib.rs` or `main.rs`) |
| `self::` | The current module |
| `super::` | The parent module. It can repeat: `super::super::` |
| A crate name (`std::`, `tokio::`, `my_app::`) | That crate. A package named `my-app` is `my_app` in paths |
| Nothing | Names in scope in the current module: its items, its `use` lines, the prelude |

A file is not part of the crate until a `mod` line declares it, once. `mod parser;` loads `parser.rs` or `parser/mod.rs`. Both layouts are valid. Follow the one the project uses. `mod` is not an include.

FAIL. Three path mistakes. For the second, a real project also gets `help: to make use of source file src/parser.rs, use mod parser in this file to declare the module`. For the third, the `help:` offers `use crate::config;`:

<!-- rust-expect: E0583, E0432, E0433 -->
```rust
mod missing; // E0583: there is no missing.rs

use crate::parser::Parser; // E0432: no `mod parser;` declares src/parser.rs

mod config {
    pub const PORT: u16 = 8080;
}

mod server {
    pub const ADDR: (&str, u16) = ("0.0.0.0", config::PORT); // E0433: a sibling is not in scope by its bare name
}
```

FAIL. Everything is private by default. A private function is E0603, a private method E0624, a private field E0616:

<!-- rust-expect: E0603, E0624, E0616 -->
```rust
mod config {
    pub struct Settings {
        port: u16,
    }

    impl Settings {
        fn is_valid(&self) -> bool {
            self.port > 0
        }
    }

    fn load() -> Settings {
        Settings { port: 8080 }
    }
}

fn start() -> u16 {
    let settings = config::load();
    if settings.is_valid() { settings.port } else { 0 }
}
```

PASS. `super::` or `crate::` reaches a sibling. `pub(crate)` opens an item to the crate and no further. `pub use` re-exports a name at a shorter path. Judgement: widen visibility by the smallest step that compiles (`pub(super)`, then `pub(crate)`, then `pub`), because `pub` on a library item changes the public API:

```rust
mod config {
    pub struct Settings {
        port: u16,
    }

    impl Settings {
        pub(crate) fn port(&self) -> u16 {
            self.port
        }
    }

    pub(crate) fn load() -> Settings {
        Settings { port: 8080 }
    }
}

mod server {
    use super::config;

    pub fn addr() -> (&'static str, u16) {
        ("0.0.0.0", config::load().port())
    }
}

pub use config::Settings;
```

Source: [Paths, The Rust Reference](https://doc.rust-lang.org/stable/reference/paths.html), [Modules, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/modules.html), [Visibility and privacy, The Rust Reference](https://doc.rust-lang.org/stable/reference/visibility-and-privacy.html), [Separating Modules into Different Files, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch07-05-separating-modules-into-different-files.html)

## Macros, binaries and libraries

A `macro_rules!` macro is in scope only after its definition, in source order. `#[macro_export]` also places it at the crate root for path lookup, whatever module it was written in.

FAIL. The exported macro is not at `crate::util::square` (E0433):

<!-- rust-expect: E0433 -->
```rust
mod util {
    #[macro_export]
    macro_rules! square {
        ($x:expr) => { $x * $x };
    }
}

fn area(side: i32) -> i32 {
    crate::util::square!(side)
}
```

PASS. The macro is at the crate root. Other crates write `my_crate::square!`:

```rust
mod util {
    #[macro_export]
    macro_rules! square {
        ($x:expr) => { $x * $x };
    }
}

fn area(side: i32) -> i32 {
    crate::square!(side)
}
```

A package with `src/lib.rs` and `src/main.rs` has two crates. In `main.rs`, `crate::` is the binary, so `use crate::config::port;` for a library item is E0432 (`could not find config in the crate root`). Name the library by the package name: `use my_app::config::port;`. Judgement: do not also add `mod config;` to `main.rs`. That compiles the file a second time, as an unrelated module with its own types.

Source: [Macros By Example, The Rust Reference](https://doc.rust-lang.org/stable/reference/macros-by-example.html), [Packages and Crates, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch07-01-packages-and-crates.html)

## std paths that are invented or outdated

Each row was compiled on 1.100.1. Check `rust-version` in `Cargo.toml` before using a replacement: `LazyLock` is wrong for a crate with `rust-version = "1.75"`. Whether std now covers a crate is in [std-replacements.md](./std-replacements.md). The edition 2024 prelude change is in [edition-2024.md](./edition-2024.md).

| Written | Result | Write | Since |
| --- | --- | --- | --- |
| `std::lazy::SyncLazy`, `std::sync::Lazy`, `std::lazy::OnceCell` | E0432 | `std::sync::LazyLock`, `std::sync::OnceLock`, `std::cell::OnceCell` | 1.80, 1.70, 1.70 |
| `option.contains(&x)` | E0599 | `option == Some(x)` or `option.is_some_and(..)` | 1.70 |
| `vec.drain_filter(f)` | E0599 | `vec.extract_if(.., f)` | 1.87 |
| `map.get_many_mut(keys)` | E0599 | `map.get_disjoint_mut(keys)` | 1.86 |
| `std::fs::try_exists(p)` | E0425 | `std::fs::exists(p)` or `Path::try_exists` | 1.81, 1.63 |
| `iter.intersperse(x)`, `map.try_insert(k, v)`, `iter.try_collect()` | E0658 | No stable method of that name. Use `collect::<Result<Vec<_>, _>>()`, the `entry` API, or a loop | |
| `assert_matches!` with no import, `use std::assert_matches::assert_matches;` | `cannot find macro`, E0432 | `use std::assert_matches;` | 1.96 |

FAIL. Names that stable std does not have on 1.100.1:

<!-- rust-expect: E0432, E0599, E0658 -->
```rust
use std::lazy::SyncLazy;

static LIMIT: SyncLazy<u32> = SyncLazy::new(|| 8);

fn over_limit(depth: Option<u32>, queue: &mut Vec<u32>) -> Vec<u32> {
    if depth.contains(&8) {
        return queue.drain_filter(|n| *n > 8).collect();
    }
    queue.iter().copied().intersperse(0).collect()
}
```

PASS. The stable names. `extract_if` needs Rust 1.87:

```rust
use std::sync::LazyLock;

static LIMIT: LazyLock<u32> = LazyLock::new(|| 8);

fn over_limit(depth: Option<u32>, queue: &mut Vec<u32>) -> Vec<u32> {
    if depth.is_some_and(|d| d > *LIMIT) {
        return queue.extract_if(.., |n| *n > *LIMIT).collect();
    }
    queue.clone()
}
```

Source: [std::sync::LazyLock](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html), [std::option::Option](https://doc.rust-lang.org/stable/std/option/enum.Option.html), [std::vec::Vec](https://doc.rust-lang.org/stable/std/vec/struct.Vec.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## Checklist

- [ ] Every `help: consider importing` line was applied before any other change
- [ ] No call into a dependency and no version number was written from memory: the locked source or docs were read
- [ ] No dependency was added only to make a name resolve. A new one was agreed first, checked with `cargo info`, and added with `cargo add`
- [ ] A missing item was checked for a feature gate (`configured out` note, `cargo tree -e features -i`)
- [ ] Every new file has a `mod` line, and the project's layout (`foo.rs` or `foo/mod.rs`) was kept
- [ ] Nothing was made `pub` wider than needed, and no dependency item is reached through a private path
- [ ] Every std API used is at or below the crate's `rust-version`
