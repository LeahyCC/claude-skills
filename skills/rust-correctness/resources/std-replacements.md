# Std replacements

Crates and workarounds that std, the language or Cargo now cover, with the Rust version each answer needs. Training data is older than the toolchain, so the habit an agent reaches for is often a crate or a trick that std has since replaced. Every version was read from the release notes, and every std API was compiled on Rust 1.100.1.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Check the version first
- Crates std now covers
- Workarounds the language now covers
- Cargo and tooling
- What std still does not cover
- Still unstable
- Checklist

## Check the version first

- Read `rust-version` in `Cargo.toml` (or `[workspace.package]`), and the `channel` in `rust-toolchain.toml` if there is one. A replacement that needs 1.80 is wrong for a crate that declares `rust-version = "1.75"`.
- Judgement: with no `rust-version`, the installed toolchain is the only limit. Use the replacement, and say in your report which version it needs.
- Judgement: raising `rust-version` to reach a std API is the user's decision, not a side effect of a fix.
- Judgement: do not swap out a dependency as a side effect of another task. It changes `Cargo.lock`, and if the crate's types appear in the public API it is a breaking change. Propose it, with the version it needs. In new code with no such dependency yet, prefer the std answer.

Source: [Rust Version](https://doc.rust-lang.org/stable/cargo/reference/rust-version.html), [Overrides](https://rust-lang.github.io/rustup/overrides.html) (the rustup book)

## Crates std now covers

| Old habit | Std answer | Since | The catch |
| --- | --- | --- | --- |
| `lazy_static!`, `once_cell::sync::Lazy` | `std::sync::LazyLock` (`std::cell::LazyCell` for one thread) | 1.80 | `LazyLock::get`, which reads without forcing, needs 1.94 |
| `once_cell::sync::OnceCell`, `once_cell::unsync::OnceCell` | `std::sync::OnceLock`, `std::cell::OnceCell` | 1.70 | `get_or_try_init` is still unstable in std (E0658, feature `once_cell_try`) |
| `#[async_trait]` | `async fn` in the trait | 1.75 | Not for `dyn Trait`, and a public trait must decide about `Send`. [async.md](./async.md) owns this |
| `atty`, `is-terminal` | `std::io::IsTerminal` | 1.70 | |
| `num_cpus::get()` | `std::thread::available_parallelism()` | 1.59 | Returns `io::Result<NonZero<usize>>`, an estimate of what the process may use. Not cached |
| crossbeam scoped threads | `std::thread::scope` | 1.63 | |
| `fs2`, `fd-lock` | `File::lock`, `lock_shared`, `try_lock`, `try_lock_shared`, `unlock` | 1.89 | The lock "may be advisory or mandatory", by platform. On Windows a file opened only for append cannot be locked: open it with `.read(true).append(true)` |
| `os_pipe::pipe()` | `std::io::pipe()` | 1.87 | |
| `dirs::home_dir()` for the home folder only | `std::env::home_dir()` | 1.87 | Deprecated from 1.29 to 1.86. The Windows fix landed in 1.85. Config and cache folders still need a crate |
| `path-absolutize`, or `canonicalize` only to get an absolute path | `std::path::absolute` | 1.79 | Does not touch the filesystem or resolve symlinks |
| `itertools::repeat_n` | `std::iter::repeat_n` | 1.82 | |
| Grouping consecutive items of a slice | `slice::chunk_by` | 1.77 | Slices only, not iterators |
| `windows(2)` then indexing | `slice::array_windows` | 1.94 | The window is `&[T; N]`, so it destructures |
| `itertools::zip` | `std::iter::zip` | 1.59 | |
| An array built in a loop, `array-init` | `std::array::from_fn` | 1.63 | |
| `drain_filter`, or `retain` that pushes to a side vector | `Vec::extract_if(range, pred)`, `HashMap::extract_if(pred)` | 1.87, 1.88 | `BTreeMap` needs 1.91. Nothing is removed unless the iterator is consumed |
| `num-integer`, hand-written helpers | `abs_diff` 1.60, unsigned `div_ceil` 1.73, `isqrt` 1.84, `midpoint` 1.85 (signed 1.87), unsigned `is_multiple_of` 1.87 | see left | Signed `div_ceil` is unstable (E0658, feature `int_roundings`) |
| A wrapper struct only to implement `Display` | `std::fmt::from_fn` | 1.93 | |
| `scopeguard` for a simple cleanup | `std::mem::DropGuard` | 1.100 | Bind it to a name such as `_guard`. `let _ = DropGuard::new(..)` runs the cleanup at once, and only 1.101 and newer reject it (`let_underscore_drop_guard`) |
| `cfg-if` | `cfg_select!` | 1.95 | |
| `assert!(matches!(..))`, the `assert_matches` crate | `assert_matches!` | 1.96 | Not in the prelude: `use std::assert_matches;` |
| `cstr!`, `CStr::from_bytes_with_nul(b"hi\0")` | `c"hi"` | 1.77 | |
| A `no_std` stand-in for `std::error::Error` | `core::error::Error` | 1.81 | |

FAIL. A `static` needs a constant initializer, and a function call that is not `const` is E0015 (`cannot call non-const associated function ... in statics`). The compiler's note says to wrap the expression in `std::sync::LazyLock::new(|| ...)`. That needs 1.80. On an older `rust-version` use `OnceLock::get_or_init` (1.70) inside an accessor function, or the crate the project already has:

<!-- rust-expect: E0015 -->
```rust
use std::collections::HashMap;

static LEVELS: HashMap<&str, u8> = HashMap::from([("debug", 0), ("info", 1)]);
```

PASS. A lazy static, a file lock and a pipe with no crate (needs 1.89):

```rust
use std::collections::HashMap;
use std::fs::File;
use std::io::{self, Read, Write};
use std::sync::LazyLock;

static LEVELS: LazyLock<HashMap<&str, u8>> =
    LazyLock::new(|| HashMap::from([("debug", 0), ("info", 1)]));

fn level(name: &str) -> Option<u8> {
    LEVELS.get(name).copied()
}

// Open `file` with `File::options().read(true).append(true)`. Without append, a second
// writer starts at its own old position and overwrites the line, lock or no lock.
fn append_line(file: &mut File, line: &str) -> io::Result<()> {
    file.lock()?;
    let written = writeln!(file, "{line}");
    file.unlock()?;
    written
}

fn through_pipe(message: &[u8]) -> io::Result<Vec<u8>> {
    let (mut reader, mut writer) = io::pipe()?;
    // This `move` drops `reader` if the read fails, which frees a writer blocked on a full pipe.
    std::thread::scope(move |scope| {
        // A write blocks while the pipe is full, so it needs its own thread. This `move` drops
        // `writer` when the thread ends, and that is what ends `read_to_end`.
        let sent = scope.spawn(move || writer.write_all(message));
        let mut out = Vec::new();
        reader.read_to_end(&mut out)?;
        sent.join().expect("write_all should not panic")?;
        Ok(out)
    })
}
```

PASS. Iterator, collection and integer helpers (needs 1.94 for `array_windows`):

```rust
use std::collections::HashMap;
use std::fmt;
use std::iter;

fn tidy(values: &mut Vec<u32>, cache: &mut HashMap<String, u32>) -> usize {
    let runs = values.chunk_by(|a, b| a == b).count();
    let rising = values.array_windows().filter(|[a, b]| a < b).count();
    let odd: Vec<u32> = values.extract_if(.., |v| !v.is_multiple_of(2)).collect();
    let stale: HashMap<String, u32> = cache.extract_if(|_, hits| *hits == 0).collect();
    let squares: [usize; 4] = std::array::from_fn(|i| i * i);
    let padding: Vec<u32> = iter::repeat_n(0, 3).collect();
    let pairs = iter::zip(&odd, &squares).count();
    runs + rising + stale.len() + padding.len() + pairs
}

fn spread(a: u32, b: u32) -> [u32; 4] {
    [a.abs_diff(b), a.midpoint(b), a.isqrt(), a.div_ceil(8)]
}

fn joined(parts: &[u32]) -> impl fmt::Display {
    fmt::from_fn(move |f| parts.iter().try_for_each(|p| write!(f, "{p};")))
}
```

Source: [Rust release notes](https://doc.rust-lang.org/stable/releases.html), [LazyLock](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html), [File](https://doc.rust-lang.org/stable/std/fs/struct.File.html), [available_parallelism](https://doc.rust-lang.org/stable/std/thread/fn.available_parallelism.html), [home_dir](https://doc.rust-lang.org/stable/std/env/fn.home_dir.html), [absolute](https://doc.rust-lang.org/stable/std/path/fn.absolute.html), [pipe](https://doc.rust-lang.org/stable/std/io/fn.pipe.html), [DropGuard](https://doc.rust-lang.org/stable/std/mem/struct.DropGuard.html), [Vec](https://doc.rust-lang.org/stable/std/vec/struct.Vec.html)

## Workarounds the language now covers

| Old habit | Now | Since | The catch |
| --- | --- | --- | --- |
| `opt.map_or(false, f)` | `opt.is_some_and(f)` | 1.70 | Clippy flags the old form: `clippy::unnecessary_map_or` |
| `opt.map_or(true, f)` | `opt.is_none_or(f)` | 1.82 | Same lint |
| `std::i32::MAX`, `std::u8::MIN` | `i32::MAX`, `u8::MIN` | 1.43 | The old integer modules are deprecated since 1.99 and warn |
| `n % d == 0` | `n.is_multiple_of(d)` | 1.87 | Unsigned only. `clippy::manual_is_multiple_of` flags it. From 1.101 it leaves a literal divisor (`n % 2 == 0`) alone |
| `if cond { Ok(()) } else { Err(e) }` | `cond.ok_or(e)`, `cond.ok_or_else(f)` | 1.98 | `ok_or` builds `e` every time |
| `addr_of!(x)`, `addr_of_mut!(x)` | `&raw const x`, `&raw mut x` | 1.82 | |
| `Infallible`, or an empty enum, for "cannot fail" | The never type `!` | 1.100 | `Infallible` is now an alias of `!`, so an `impl` for each is E0119 |
| Nested `if let` | Let chains | 1.88 | Edition 2024 only. See [edition-2024.md](./edition-2024.md) |
| A nested `match` or `if let` inside a match arm | `if let` guards: `Some(x) if let Ok(n) = x.parse() => ..` | 1.95 | |
| `#[allow(lint)]` | `#[expect(lint, reason = "..")]` | 1.81 | Warns when the lint stops firing. See [escape-hatches.md](./escape-hatches.md) |
| A named `const` only to force compile-time evaluation | `const { .. }` blocks | 1.79 | |
| `match` or `if let` with an early return, then the value | `let ... else` | 1.65 | |
| An `as_any()` or `as_super()` method on a trait | Upcasting: `&dyn Sub` coerces to `&dyn Super` | 1.86 | `Super` must be a supertrait of `Sub` |
| `split_at_mut`, or `unsafe`, for two `&mut` into one slice or map | `get_disjoint_mut([i, j])` | 1.86 | A slice returns `Err` on overlap. `HashMap` panics on overlapping keys |

FAIL. Five old habits that compile on 1.100.1, each with a warning that names its replacement:

<!-- rust-expect: clippy::unnecessary_map_or, clippy::manual_is_multiple_of, clippy::manual_repeat_n, clippy::manual_c_str_literals, clippy::legacy_numeric_constants, deprecated -->
```rust
use std::ffi::CStr;

fn old(role: Option<&str>, n: u32, step: u32) -> (bool, bool, bool, usize, i32) {
    let admin = role.map_or(false, |r| r == "admin");
    let aligned = n % step == 0;
    let c_name = CStr::from_bytes_with_nul(b"hello\0").is_ok();
    let zeros = std::iter::repeat(0).take(3).count();
    (admin, aligned, c_name, zeros, std::i32::MAX)
}
```

PASS. The current forms (needs 1.100 for `!`, edition 2024 for the let chain):

```rust
use std::assert_matches;
use std::ffi::CStr;
use std::fmt::Debug;

const NAME: &CStr = c"hello";
const SEPARATOR: char = cfg_select! {
    windows => '\\',
    _ => '/',
};

fn checks(role: Option<&str>, limit: Option<u32>, n: u32) -> Result<(), String> {
    assert_matches!(role, Some(r) if !r.is_empty());
    let allowed = role.is_some_and(|r| r == "admin") || limit.is_none_or(|max| n <= max);
    allowed.ok_or_else(|| format!("{n} is over the limit, max is {}", i32::MAX))
}

fn high_port(input: Option<&str>) -> Option<u16> {
    if let Some(text) = input
        && let Ok(port) = text.parse::<u16>()
        && port > 1024
    {
        return Some(port);
    }
    None
}

// The error type `!` says this cannot fail, so `let Ok(..)` needs no `else`.
fn parse_any(text: &str) -> Result<String, !> {
    Ok(text.trim().to_owned())
}

fn trimmed(text: &str) -> String {
    let Ok(value) = parse_any(text);
    value
}

trait Shape: Debug {}

fn as_debug(shape: &dyn Shape) -> &dyn Debug {
    shape
}

fn swap_ends(values: &mut [u32]) {
    let last = values.len().saturating_sub(1);
    if let Ok([first, end]) = values.get_disjoint_mut([0, last]) {
        std::mem::swap(first, end);
    }
}

fn second_ptr(pair: &(u8, u32)) -> *const u32 {
    &raw const pair.1
}
```

Source: [Rust release notes](https://doc.rust-lang.org/stable/releases.html), [assert_matches](https://doc.rust-lang.org/stable/std/macro.assert_matches.html), [cfg_select](https://doc.rust-lang.org/stable/std/macro.cfg_select.html), [bool](https://doc.rust-lang.org/stable/std/primitive.bool.html), [HashMap](https://doc.rust-lang.org/stable/std/collections/struct.HashMap.html)

## Cargo and tooling

| Old habit | Now | Since | The catch |
| --- | --- | --- | --- |
| `cargo-edit` to add and remove dependencies | `cargo add`, `cargo remove` | 1.62, 1.66 | `cargo add` picks a version that fits `rust-version` since 1.79 |
| Opening crates.io to read about a crate | `cargo info <crate>` | 1.82 | |
| `#![deny(..)]` in every crate root, or lint flags in `RUSTFLAGS` | `[lints]` and `[workspace.lints]` in `Cargo.toml` | 1.74 | See [toolchain-and-lints.md](./toolchain-and-lints.md) |
| `RUSTFLAGS="-D warnings"` in CI | `--config "build.warnings='deny'"` on the command, or `CARGO_BUILD_WARNINGS=deny` | 1.97 | Local packages only, and only warnings that are lints. The rule is in [verification.md](./verification.md#denying-warnings) |
| Pinning old dependency versions by hand for an old compiler | `rust-version` plus `resolver = "3"` | 1.84 | Edition 2024 implies resolver 3. It prefers versions whose `rust-version` fits, and falls back to newer ones |
| `cargo-udeps` or `cargo-machete` for a first check | Cargo's own lint `cargo::unused_dependencies`, set in `[lints.cargo]` | 1.100 | Warns by default, but only when `rust-version` is 1.79 or newer, or unset. Never checks `[dev-dependencies]`. See below |
| A script that publishes workspace crates in order | `cargo publish --workspace` | 1.90 | |
| `--target wasm32-wasi` | `--target wasm32-wasip1` | 1.78 | The old name was removed in 1.84 |

`cargo::unused_dependencies` fires on a plain `cargo check` as `warning: unused dependency`. A clean build does not prove every dependency is used. Cargo's documentation lists what the lint misses:

- It needs a `rust-version` of 1.79 or newer, or none ("Minimal package.rust-version: 1.79.0").
- `[dev-dependencies]` are never checked.
- `cargo check --bin foo` skips `[dependencies]`, and `-p foo` skips path dependencies.
- A dependency kept only to turn on a feature of another crate is a false positive.

Recorded on 1.100.1: an unused `thiserror` was reported. An unused dev-dependency was not, with or without `--all-targets`. An unused `anyhow` in a package with `rust-version = "1.75"` was not reported either. The two external tools were not run for this file. By their own documentation, cargo-machete searches the source text without building and cargo-udeps needs a nightly toolchain.

Source: [Cargo changelog](https://doc.rust-lang.org/nightly/cargo/CHANGELOG.html), [Lints](https://doc.rust-lang.org/stable/cargo/reference/lints.html), [Configuration](https://doc.rust-lang.org/stable/cargo/reference/config.html), [Dependency resolution](https://doc.rust-lang.org/stable/cargo/reference/resolver.html)

## What std still does not cover

These stay as crates on 1.101. Judgement: do not hand-roll them.

- An async runtime. The Book: "Most languages that support async bundle a runtime, but Rust does not."
- `async-trait`, or boxing by hand, when a trait with async methods is used as `dyn Trait`. See [async.md](./async.md).
- serde, regex and rand. Std has no serialization or regex module, and `std::random` is unstable (E0658). `once_cell` stays for fallible init while `get_or_try_init` is unstable.

Source: [Futures and the Async Syntax](https://doc.rust-lang.org/stable/book/ch17-01-futures-and-syntax.html), [The Rust Standard Library](https://doc.rust-lang.org/stable/std/index.html)

## Still unstable

Each of these fails on stable 1.100.1 with E0658. On a project that builds with stable, a fix that needs one is the wrong fix: do not add `#![feature(..)]` or move to nightly to make it compile. Judgement: the last column names the usual stable substitute, which is not always an equivalent.

| Feature | Stable 1.100.1 says | Use instead |
| --- | --- | --- |
| `gen` blocks | `gen blocks are experimental` (edition 2024 only reserves the keyword) | `std::iter::from_fn`, or a struct that implements `Iterator` |
| `try` blocks | `` `try` expression is experimental `` | A helper function or closure that uses `?` |
| Type alias `impl Trait` | `` `impl Trait` in type aliases is unstable `` | A named type, generics, or `Box<dyn Trait>` |
| Specialization (`default fn`) | `specialization is experimental` | Separate traits or a wrapper type |
| Const trait impls (`const impl`, `const trait`) | `const trait impls are experimental` | A `const fn` |
| Portable SIMD (`std::simd`) | `` use of unstable library feature `portable_simd` `` | `std::arch` intrinsics, or plain loops the compiler can vectorize |
| `f16`, `f128` | `` the type `f16` is unstable `` | `f32`, `f64` |

<!-- rust-expect: E0658, "gen blocks are experimental", "`try` expression is experimental", "`impl Trait` in type aliases is unstable", "specialization is experimental", "const trait impls are experimental", "use of unstable library feature `portable_simd`", "the type `f16` is unstable", "the type `f128` is unstable" -->
```rust
use std::simd::f32x4;

type Evens = impl Iterator<Item = u32>;

#[define_opaque(Evens)]
fn evens() -> Evens {
    gen {
        yield 0;
    }
}

const trait Scale {
    fn scale(&self) -> u32;
}

impl<T> Scale for T {
    default fn scale(&self) -> u32 {
        1
    }
}

fn sum(a: &str, b: &str) -> Option<u32> {
    try { a.parse::<u32>().ok()? + b.parse::<u32>().ok()? }
}

fn widen(x: f16, lanes: f32x4) -> (f128, f32x4) {
    (f128::from(x), lanes)
}
```

Three more, each checked on 1.100.1:

- Cargo script. `cargo hello.rs` answers ``error: running the file `hello.rs` requires `-Zscript` ``, and `cargo -Zscript hello.rs` answers ``error: the `-Z` flag is only accepted on the nightly channel of Cargo``. Use a normal package.
- The allocator API is partly stable since 1.100: the `Allocator` trait, `Global`, `System`, and the `Box` and `Vec` constructors such as `Box::new_in`, `Vec::new_in` and `Vec::with_capacity_in`. `VecDeque::new_in` and `Rc::new_in` still fail with E0658 (feature `allocator_ext`).
- The next-generation trait solver is not the default on stable. Release notes list it for coherence (1.84) and the orphan check (1.100) only, and `-Znext-solver` is refused on stable.

Source: [Rust 1.100.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-11000-2026-11-12), [Rust 1.84.0 release notes](https://doc.rust-lang.org/stable/releases.html#version-1840-2025-01-09), [Allocator](https://doc.rust-lang.org/stable/std/alloc/trait.Allocator.html), [Cargo changelog](https://doc.rust-lang.org/nightly/cargo/CHANGELOG.html)

## Checklist

- [ ] `rust-version` was read before using any row, and each new API's version is at or below it
- [ ] No dependency was removed or swapped as a side effect. It was proposed, with the version it needs
- [ ] `assert_matches!` has `use std::assert_matches;`, and let chains appear only on edition 2024
- [ ] No `#![feature(..)]`, no nightly-only flag, nothing from the "Still unstable" table
- [ ] `async-trait` was kept where the trait is used as `dyn`
- [ ] A clean `cargo check` was not taken as proof that dev-dependencies are used
