# Edition 2024

What code written with older habits does under edition 2024, and what to write instead. Edition 2024 shipped in Rust 1.85. Every result quoted here was produced on Rust 1.100.1.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- The edition is the project's choice
- Hard errors
- Warnings
- Silent behaviour changes
- Edition 2024 or only a newer compiler
- Changed after the edition shipped
- Migrating when asked
- The next edition
- Checklist

## The edition is the project's choice

- Read `edition` in `Cargo.toml` before writing code, and write code that fits it. Each package in a workspace has its own. With no `edition` key, Cargo uses 2015.
- Judgement: do not change `edition` unless the user asks. It is a project decision, and it changes behaviour as well as syntax.
- `cargo new` on 1.100.1 writes `edition = "2024"`, so a new crate gets every rule in this file.
- Edition 2024 needs Rust 1.85. Cargo refuses a 2024 package with a lower `rust-version`: `rust-version 1.70 is incompatible with the version (1.85.0) required by the specified edition (2024)`.
- The fixes below compile on 2021 and 2024 unless a row says otherwise. Some need a minimum compiler (`unsafe extern`, `#[unsafe(..)]` and `use<..>` need 1.82), so check `rust-version` on a 2021 crate first. See [toolchain-and-lints.md](./toolchain-and-lints.md).

Source: [Creating a new project](https://doc.rust-lang.org/stable/edition-guide/editions/creating-a-new-project.html), [Transitioning an existing project to a new edition](https://doc.rust-lang.org/stable/edition-guide/editions/transitioning-an-existing-project-to-a-new-edition.html), [Rust 2024](https://doc.rust-lang.org/stable/edition-guide/rust-2024/index.html)

## Hard errors

| Compiles on 2021 | Edition 2024 says | Fix |
| --- | --- | --- |
| `extern "C" { .. }` | `error: extern blocks must be unsafe` | `unsafe extern "C" { .. }`, and mark each item `safe` or `unsafe` |
| `#[no_mangle]`, `#[export_name = ".."]`, `#[link_section = ".."]` | `error: unsafe attribute used without unsafe` | `#[unsafe(no_mangle)]` and so on |
| `std::env::set_var`, `remove_var`, `CommandExt::before_exec` called as safe functions | E0133 | `unsafe { .. }` with the reason no other thread can be running. For a child process, `Command::env` needs no `unsafe`. `pre_exec` replaces `before_exec` |
| `let (a, mut b) = &pair;` | `error: cannot mutably bind by value within an implicitly-borrowing pattern` | Write the reference in the pattern: `let &(a, mut b) = &pair;` |
| `Some(ref s)` matched against `&Option<T>` | `error: cannot explicitly borrow within an implicitly-borrowing pattern` | Drop the `ref` |
| `Some(&n)` matched against `&Option<&T>` | `error: cannot explicitly dereference within an implicitly-borrowing pattern` | `&Some(&n)`, or match on `*slot` so the pattern starts at the value |
| `fn gen()`, `rng.gen()`, any name `gen` | ``error: expected identifier, found reserved keyword `gen` `` | `r#gen`, as in `rng.r#gen()`. Or the method's newer name, if the locked version of the crate has one ([names-and-paths.md](./names-and-paths.md)) |
| `&COUNTER` or `&mut COUNTER` on a `static mut` | `error: creating a shared reference to mutable static` (lint `static_mut_refs`, deny on 2024, warn on 2021) | An immutable `static` holding an atomic, a `Mutex` or a `OnceLock`. `&raw const` only when a raw pointer is what you need. See [escape-hatches.md](./escape-hatches.md) |
| A caller keeps the result of `fn f(x: &T) -> impl Trait` after `x` is gone | E0597 at the caller | `-> impl Trait + use<>` on `f`, when the result holds no borrow |
| `{ &String::from("x") }.len()` | E0716 | Bind the block to a local, then call the method |
| `boxed_slice.into_iter()` used as `&T` | A type error such as E0614: the items are `T` now | `.iter()` |
| Your own trait method named `poll` or `into_future`, called on a future | E0034, or the call picks `Future::poll` and fails with E0061 | `<_ as MyTrait>::poll(&x)` |
| `#"text"#` or `##` in macro input | `error: invalid string literal`, `error: reserved multi-hash token is forbidden` | Put spaces between the tokens |
| `[project]`, `[dev_dependencies]`, `[build_dependencies]`, `default_features`, `crate_type`, `proc_macro` in `Cargo.toml` | The manifest fails to load: `` `dev_dependencies` is unsupported as of the 2024 edition; instead use `dev-dependencies` `` | `[package]` and the hyphenated names |

FAIL. Five old habits in one file. It compiles on 2021 with no warning. On 2024 it gives four errors and, for the `unsafe fn`, a warning:

<!-- rust-expect: "extern blocks must be unsafe", "unsafe attribute used without unsafe", E0133, "get_unchecked` is unsafe and requires unsafe block", E0597 -->
```rust
extern "C" {
    fn abs(x: i32) -> i32;
}

#[no_mangle]
pub extern "C" fn plugin_version() -> u32 {
    1
}

fn configure() {
    std::env::set_var("APP_MODE", "test");
}

unsafe fn first_unchecked(bytes: &[u8]) -> u8 {
    *bytes.get_unchecked(0)
}

fn ids(_config: &str) -> impl Iterator<Item = u32> {
    0..3
}

fn all_ids() -> impl Iterator<Item = u32> {
    let config = String::from("local");
    ids(&config)
}
```

PASS. Each one fixed. This compiles on 2021 and 2024, on Rust 1.82 or later:

```rust
unsafe extern "C" {
    // `abs` accepts every `i32`, so callers need no `unsafe`.
    safe fn abs(x: i32) -> i32;
}

// SAFETY: no other symbol in the program is named `plugin_version`.
#[unsafe(no_mangle)]
pub extern "C" fn plugin_version() -> u32 {
    abs(-1).unsigned_abs()
}

fn configure() {
    // SAFETY: called first thing in `main`, before any thread is spawned.
    unsafe { std::env::set_var("APP_MODE", "test") };
}

unsafe fn first_unchecked(bytes: &[u8]) -> u8 {
    // SAFETY: the caller promises `bytes` is not empty.
    unsafe { *bytes.get_unchecked(0) }
}

fn ids(_config: &str) -> impl Iterator<Item = u32> + use<> {
    0..3
}

fn all_ids() -> impl Iterator<Item = u32> {
    let config = String::from("local");
    ids(&config)
}
```

FAIL. `gen` is a keyword on 2024. Only the second call is an error. `r#gen` names the same method on every edition:

<!-- rust-expect: "expected identifier, found reserved keyword `gen`" -->
```rust
struct Dice;

impl Dice {
    fn r#gen(&self) -> u32 {
        4
    }
}

fn roll(dice: &Dice) -> (u32, u32) {
    (dice.r#gen(), dice.gen())
}
```

Source: [Unsafe extern blocks](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-extern.html), [Unsafe attributes](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-attributes.html), [Newly unsafe functions](https://doc.rust-lang.org/stable/edition-guide/rust-2024/newly-unsafe-functions.html), [Match ergonomics reservations](https://doc.rust-lang.org/stable/edition-guide/rust-2024/match-ergonomics.html), [gen keyword](https://doc.rust-lang.org/stable/edition-guide/rust-2024/gen-keyword.html), [Disallow references to static mut](https://doc.rust-lang.org/stable/edition-guide/rust-2024/static-mut-references.html), [RPIT lifetime capture rules](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rpit-lifetime-capture.html), [Tail expression temporary scope](https://doc.rust-lang.org/stable/edition-guide/rust-2024/temporary-tail-expr-scope.html), [Add IntoIterator for Box<[T]>](https://doc.rust-lang.org/stable/edition-guide/rust-2024/intoiterator-box-slice.html), [Changes to the prelude](https://doc.rust-lang.org/stable/edition-guide/rust-2024/prelude.html), [Reserved syntax](https://doc.rust-lang.org/stable/edition-guide/rust-2024/reserved-syntax.html), [Cargo: Table and key name consistency](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-table-key-names.html)

## Warnings

| Old code | Edition 2024 says | Fix |
| --- | --- | --- |
| An unsafe call inside an `unsafe fn` with no `unsafe {}` block (`first_unchecked` above) | Warning E0133, lint `unsafe_op_in_unsafe_fn`: `call to unsafe function .. is unsafe and requires unsafe block`. Silent on 2021 | Wrap each unsafe operation in `unsafe {}` with a `// SAFETY:` comment |

Three warnings on a 2021 crate announce a 2024 error: `static_mut_refs`, `boxed_slice_into_iter`, and Cargo's `` `dev_dependencies` is deprecated in favor of `dev-dependencies` and will not work in the 2024 edition ``. Judgement: fix them when you touch that code.

Source: [unsafe_op_in_unsafe_fn warning](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-op-in-unsafe-fn.html)

## Silent behaviour changes

These compile on both editions and act differently. No error tells you. Judgement: check them by hand in any code moved from 2021, and in any 2021 habit you bring to a 2024 crate.

| Code | 2021 | 2024 | If you need the other behaviour |
| --- | --- | --- | --- |
| `if let P = expr { A } else { B }` | Temporaries in `expr` (lock guards, `RefCell` borrows) live until after `B` | Dropped before `B` runs | `match` keeps the 2021 timing on both editions |
| Tail expression of a block or function | Its temporaries drop after the block's locals | They drop before the locals | Bind the value to a local so the order is written out |
| `fn f(x: &T) -> impl Trait` | The return type captures no lifetime it does not name | It captures every lifetime in scope, so the result borrows from `x` | `+ use<>`, or `+ use<'a, T>` to list what is captured |
| `$e:expr` in `macro_rules!` | Does not match `const { .. }` or `_` | Matches both, so an earlier arm can win | `$e:expr_2021` (since 1.83) |
| `boxed_slice.into_iter()` | Yields `&T`, and the box survives | Yields `T`, and the box is consumed | `.iter()` |
| Dependency resolution | `resolver = "2"`: newest version that matches | `resolver = "3"`: prefers versions whose `rust-version` fits the package's | Set `resolver` yourself. A virtual workspace must set it in `[workspace]` either way |
| Doc tests | One binary per test | Combined into one binary. `Location::caller()` and `type_name` give other values | The `standalone_crate` tag on that test |
| `include!`, `include_str!` or `include_bytes!` inside a doc test that came from `#[doc = include_str!("../README.md")]` | Path is relative to the `.rs` file | Relative to the Markdown file | Fix the path |
| `cargo fmt` | Style edition 2021 | Style edition 2024: other sorting, and formatting fixes | `style_edition = "2021"` in `rustfmt.toml` |

FAIL. On 2021 the `Ref` from `slot.borrow()` lives through the `else` block, so the write is refused:

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0502 -->
```rust
use std::cell::RefCell;

fn fill(slot: &mut RefCell<Option<u32>>) {
    if let Some(n) = *slot.borrow() {
        println!("already {n}");
    } else {
        *slot.get_mut() = Some(1);
    }
}
```

The same code compiles on 2024, because the `Ref` is dropped before `else`:

```rust
use std::cell::RefCell;

fn fill(slot: &mut RefCell<Option<u32>>) {
    if let Some(n) = *slot.borrow() {
        println!("already {n}");
    } else {
        *slot.get_mut() = Some(1);
    }
}
```

Recorded runs on 1.100.1, all compiling on both editions:

- `fill` taking `&RefCell` and writing with `*slot.borrow_mut() = Some(1)`: 2021 panics with `RefCell already borrowed`, 2024 runs. With an `RwLock` the 2021 build deadlocks.
- A function ending in `Loud("temporary").id()` after `let local = Loud("local");`: 2021 drops `local` first, 2024 drops the temporary first.
- A macro with the arms `($e:expr)` then `(const $e:expr)`, called with `const { 1 + 1 }`: 2021 takes the second arm, 2024 the first.

Source: [if let temporary scope](https://doc.rust-lang.org/stable/edition-guide/rust-2024/temporary-if-let-scope.html), [Tail expression temporary scope](https://doc.rust-lang.org/stable/edition-guide/rust-2024/temporary-tail-expr-scope.html), [RPIT lifetime capture rules](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rpit-lifetime-capture.html), [Macro fragment specifiers](https://doc.rust-lang.org/stable/edition-guide/rust-2024/macro-fragment-specifiers.html), [Add IntoIterator for Box<[T]>](https://doc.rust-lang.org/stable/edition-guide/rust-2024/intoiterator-box-slice.html), [Cargo: Rust-version aware resolver](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-resolver.html), [Rustdoc combined tests](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-doctests.html), [Rustdoc nested include! change](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-nested-includes.html), [Rustfmt: Style edition](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustfmt-style-edition.html)

## Edition 2024 or only a newer compiler

A new feature is not always a 2024 feature. Check both `edition` and `rust-version` before using a row.

| Feature | Needs | On edition 2021 with Rust 1.100.1 |
| --- | --- | --- |
| Let chains: `if let A = x && let B = y && cond` | Edition 2024 and 1.88 | `error: let chains are only allowed in Rust 2024 or later` |
| `Future` and `IntoFuture` with no `use` | Edition 2024 | E0405. Write `std::future::Future` |
| Async closures `async \|x\| ..` and the `AsyncFn` traits | 1.85 | Compiles |
| `unsafe extern`, `safe fn` in an extern block, `#[unsafe(attr)]` | 1.82 | Compiles |
| `use<..>` on a return type (inside a trait definition: 1.87) | 1.82 | Compiles |
| `gen` blocks | Nightly. 2024 only reserves the keyword | See [std-replacements.md](./std-replacements.md) |

FAIL. Let chains on a 2021 crate. Nest the `if let`s or use `let ... else` there. The same function compiles on 2024, and a passing chain is in [std-replacements.md](./std-replacements.md):

<!-- rust-edition: 2021 -->
<!-- rust-expect: "let chains are only allowed in Rust 2024 or later" -->
```rust
fn high_port(input: Option<&str>) -> Option<u16> {
    if let Some(text) = input
        && let Ok(port) = text.parse::<u16>()
        && port > 1024
    {
        return Some(port);
    }
    None
}
```

Source: [let chains in if and while](https://doc.rust-lang.org/stable/edition-guide/rust-2024/let-chains.html), [Changes to the prelude](https://doc.rust-lang.org/stable/edition-guide/rust-2024/prelude.html), [Rust 1.88.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-1880-2025-06-26), [Rust 1.85.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-1850-2025-02-20), [Rust 1.82.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-1820-2024-10-17)

## Changed after the edition shipped

Three rules that older notes call "2024 only" and are not, on a current compiler.

| Rule | Was | Now |
| --- | --- | --- |
| Never type fallback: an unconstrained type next to `!` or `?` is inferred as `!`, not `()` | Edition 2024 only | Every edition since 1.100 |
| `dep = { workspace = true, default-features = false }` in a 2024 package, when the workspace entry leaves default features on | Rejected by Cargo 1.85 to 1.98: `` `default-features = false` cannot override workspace's `default-features` `` | Since 1.99 it turns the default features off. On 2021 it is still ignored, with a warning |
| A `macro_rules!` matcher with no fragment specifier (`$name`) | Hard error on 2024 only | `error: missing fragment specifier` on every edition since 1.89 |

FAIL. `load` is generic over its `Ok` type and nothing names it. The block is marked 2021 to show the edition no longer matters. The fix is to name the type, `load::<()>()?;`:

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0277 -->
```rust
fn load<T: Default>() -> Result<T, String> {
    Ok(T::default())
}

fn run() -> Result<(), String> {
    load()?;
    Ok(())
}
```

Source: [Never type fallback change](https://doc.rust-lang.org/stable/edition-guide/rust-2024/never-type-fallback.html), [Rust 1.100.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-11000-2026-11-12), [Cargo: Override inherited default-features](https://doc.rust-lang.org/stable/edition-guide/rust-2024/cargo-inherited-default-features.html), [Rust 1.99.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-1990-2026-10-01), [Missing macro fragment specifiers](https://doc.rust-lang.org/stable/edition-guide/rust-2024/missing-macro-fragment-specifiers.html)

## Migrating when asked

Use when: the user asks to move a package to edition 2024.
Not when: you are fixing something else (judgement). An edition change touches many files and changes behaviour.

The Edition Guide's steps, in order. It suggests separate commits for the dependency update and for the reformat. Run them one at a time, not as a block.

```bash
cargo update                       # 1. ask first: it moves every dependency in Cargo.lock
cargo fix --edition --all-features # 2. needs a clean tree. Only sees code it compiles: repeat with --target per platform
# 3. set edition = "2024" in Cargo.toml (cargo fix does not)
cargo build && cargo test          # 4. the tests include doc tests
cargo fmt                          # 5. its own commit: the 2024 style moves many lines
```

- Judgement: step 1 is in the Guide, and it is the one step that changes something the user did not name. Ask before running it, or skip it and say so in the report.
- `cargo fix` refuses a tree with uncommitted changes: `error: the working directory of this package has uncommitted changes, and cargo fix can potentially perform destructive changes`. It offers `--allow-dirty`. Do not pass that to get past the error. Commit first if the user has said you may, or ask, so that what `cargo fix` rewrote stays apart from every other change.

What `cargo fix --edition` left alone, in a run on a 2021 crate holding every habit in this file:

| Left alone | What to do |
| --- | --- |
| `&COUNTER` on a `static mut` | It warns and rewrites nothing, and the build fails after step 3. Redesign the static |
| Tail expression drop order | It warns `relative drop order changing in Rust 2024` (lint `tail_expr_drop_order`) and rewrites nothing. Read each one |
| Doc tests | Not touched. A doc test that calls `gen()` fails in step 4 |
| Macros: proc macros, and `macro_rules!` that the crate itself never calls. Code a build script generates | Fix by hand |
| The resolver, `standalone_crate` tags, nested `include!` paths | No automatic fix |

What it rewrote needs review too. It keeps the 2021 behaviour, which is not always what you want:

- `if let .. else` became `match` to keep the old drop timing, and every `$e:expr` became `$e:expr_2021`. Revert each one where the 2024 behaviour is fine. For `expr`, that is every macro with no arm starting with `const` or `_`.
- `+ use<>`, `let &(ref a, mut b)`, `r#gen`, `.iter()` and the `Cargo.toml` key names keep behaviour. Read them and move on.
- It wrapped the whole body of each `unsafe fn` in one `unsafe {}`, and each `set_var` call in `unsafe {}` under a `FIXME` comment. `clippy::undocumented_unsafe_blocks` fires on both. The tool cannot tell whether the call is sound. You must.

Source: [Transitioning an existing project to a new edition](https://doc.rust-lang.org/stable/edition-guide/editions/transitioning-an-existing-project-to-a-new-edition.html), [Advanced migrations](https://doc.rust-lang.org/stable/edition-guide/editions/advanced-migrations.html)

## The next edition

No official page announces one. The Edition Guide ends at Rust 2024 and says only that there is "roughly a three year window" between editions. On 1.100.1, `cargo new --edition` offers 2015, 2018, 2021 and 2024, and rustc reports `the latest edition supported by this Rust version is 2024`.

Source: [Transitioning an existing project to a new edition](https://doc.rust-lang.org/stable/edition-guide/editions/transitioning-an-existing-project-to-a-new-edition.html)

## Checklist

- [ ] `edition` was read from `Cargo.toml` and not changed, unless the user asked for a migration
- [ ] On 2024: `unsafe extern`, `#[unsafe(no_mangle)]`, `unsafe {}` around `set_var`, no reference to a `static mut`, no plain `gen` identifier
- [ ] Every `unsafe {}` added for the edition has a `// SAFETY:` reason that was checked, not a `FIXME`
- [ ] Each `if let .. else` and tail expression that holds a guard was checked for drop timing
- [ ] No let chain on edition 2021, and each version-gated fix was checked against `rust-version`
- [ ] After a migration: `cargo test` ran (doc tests included), and each `match` and `expr_2021` that `cargo fix` wrote was reviewed
