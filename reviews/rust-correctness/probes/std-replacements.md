# Probes for std-replacements.md

Compiled proofs for the table rows of `skills/rust-correctness/resources/std-replacements.md` that have no checked sample in the skill file. Not shipped to users.

## Crates std now covers

Rows "lazy_static", "once_cell OnceCell" and "dirs::home_dir": `LazyCell`, `LazyLock::get`, `std::cell::OnceCell`, `OnceLock` and `std::env::home_dir`.

```rust
use std::cell::{LazyCell, OnceCell};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{LazyLock, OnceLock};

static LEVELS: LazyLock<HashMap<&str, u8>> = LazyLock::new(|| HashMap::from([("debug", 0)]));
static CONFIG_PATH: OnceLock<PathBuf> = OnceLock::new();

thread_local! {
    static SCRATCH: LazyCell<Vec<u8>> = LazyCell::new(|| vec![0; 16]);
}

fn scratch_len() -> usize {
    SCRATCH.with(|buffer| buffer.len())
}

fn peek() -> Option<usize> {
    LazyLock::get(&LEVELS).map(HashMap::len)
}

fn cell_once() -> u32 {
    let cell: OnceCell<u32> = OnceCell::new();
    *cell.get_or_init(|| 7)
}

fn config_path() -> Option<&'static PathBuf> {
    let home = std::env::home_dir()?;
    Some(CONFIG_PATH.get_or_init(|| home.join(".apprc")))
}
```

Row "once_cell OnceCell", the catch: `get_or_try_init` is unstable.

<!-- rust-expect: E0658, "use of unstable library feature `once_cell_try`" -->
```rust
use std::sync::OnceLock;

static PORT: OnceLock<u16> = OnceLock::new();

fn port() -> Result<&'static u16, String> {
    PORT.get_or_try_init(|| Ok(8080))
}
```

Rows "atty", "num_cpus", "crossbeam scoped threads", "fs2" and "path-absolutize": `IsTerminal`, `available_parallelism`, `thread::scope`, the other four `File` lock methods and `path::absolute`.

```rust
use std::fs::File;
use std::io::{self, IsTerminal};
use std::path::{Path, PathBuf};
use std::thread;

fn use_color() -> bool {
    io::stdout().is_terminal()
}

fn double_all(values: &mut [u64]) {
    let workers = thread::available_parallelism().map_or(1, |n| n.get());
    let size = values.len().div_ceil(workers).max(1);
    thread::scope(|s| {
        for chunk in values.chunks_mut(size) {
            s.spawn(|| chunk.iter_mut().for_each(|v| *v *= 2));
        }
    });
}

fn locks(file: &File) -> io::Result<bool> {
    file.lock_shared()?;
    file.unlock()?;
    let got = file.try_lock().is_ok() || file.try_lock_shared().is_ok();
    file.unlock()?;
    Ok(got)
}

fn absolute(path: &Path) -> io::Result<PathBuf> {
    std::path::absolute(path)
}
```

Rows "drain_filter", "num-integer" and "scopeguard": `BTreeMap::extract_if`, signed `midpoint` and `DropGuard`.

```rust
use std::collections::BTreeMap;
use std::mem::DropGuard;
use std::path::PathBuf;

fn drain_zeros(tree: &mut BTreeMap<u32, u32>) -> usize {
    tree.extract_if(.., |_, value| *value == 0).count()
}

fn middle(a: i32, b: i32) -> i32 {
    a.midpoint(b)
}

fn name_len_then_delete(path: PathBuf) -> usize {
    let guard = DropGuard::new(path, |p| drop(std::fs::remove_file(p)));
    guard.as_os_str().len()
}
```

Row "num-integer", the catch: signed `div_ceil` is unstable.

<!-- rust-expect: E0658, "use of unstable library feature `int_roundings`" -->
```rust
fn pages(items: i32) -> i32 {
    items.div_ceil(8)
}
```

Row "no_std stand-in for std::error::Error": `core::error::Error`.

```rust
#[derive(Debug)]
struct ParseError;

impl core::fmt::Display for ParseError {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str("parse error")
    }
}

impl core::error::Error for ParseError {}
```

Row "assert_matches", the catch: without the `use` the macro is not found.

<!-- rust-expect: "cannot find macro `assert_matches` in this scope" -->
```rust
fn check(role: Option<&str>) {
    assert_matches!(role, Some(_));
}
```

## Workarounds the language now covers

Row "`opt.map_or(true, f)`": the same Clippy lint as the `false` form.

<!-- rust-expect: clippy::unnecessary_map_or -->
```rust
fn within(limit: Option<u32>, n: u32) -> bool {
    limit.map_or(true, |max| n <= max)
}
```

Row "`std::i32::MAX`, `std::u8::MIN`": the second path warns too.

<!-- rust-expect: deprecated, clippy::legacy_numeric_constants -->
```rust
fn lowest() -> u8 {
    std::u8::MIN
}
```

Row "`Infallible`", the catch: an impl for each is a conflict.

<!-- rust-expect: E0119 -->
```rust
use std::convert::Infallible;

trait Mark {}

impl Mark for Infallible {}
impl Mark for ! {}
```

Rows "`if let` guards", "`#[expect]`", "`const { .. }` blocks", "`let ... else`", "upcasting" and "`get_disjoint_mut`" on a `HashMap`.

```rust
use std::any::Any;
use std::collections::HashMap;

fn port_or_zero(input: Option<&str>) -> u16 {
    match input {
        Some(text) if let Ok(port) = text.parse::<u16>() => port,
        _ => 0,
    }
}

#[expect(non_snake_case, reason = "matches the wire format name")]
fn getHTTPStatus() -> u16 {
    200
}

fn buffers() -> [Vec<u8>; 4] {
    [const { Vec::new() }; 4]
}

fn first_word(line: &str) -> &str {
    let Some((word, _)) = line.split_once(' ') else {
        return line;
    };
    word
}

trait Plugin: Any {}

fn as_any(plugin: &dyn Plugin) -> &dyn Any {
    plugin
}

fn swap_scores(scores: &mut HashMap<&str, u32>) {
    if let [Some(a), Some(b)] = scores.get_disjoint_mut(["ann", "bob"]) {
        std::mem::swap(a, b);
    }
}
```

Row "`#[expect]`", the catch: it warns when the lint does not fire.

<!-- rust-expect: unfulfilled_lint_expectations -->
```rust
#[expect(non_snake_case, reason = "nothing here breaks the lint")]
fn status() -> u16 {
    200
}
```

## What std still does not cover

Bullet "rand": `std::random` is unstable.

<!-- rust-expect: E0658, "use of unstable library feature `random`" -->
```rust
fn roll() -> u8 {
    std::random::random(..)
}
```

## Still unstable

One block per table row, so each message is proved on its own.

Row "`gen` blocks".

<!-- rust-expect: E0658, "gen blocks are experimental" -->
```rust
fn evens() -> impl Iterator<Item = u32> {
    gen {
        yield 0;
    }
}
```

Row "`try` blocks".

<!-- rust-expect: E0658, "`try` expression is experimental" -->
```rust
fn sum(a: &str, b: &str) -> Option<u32> {
    try { a.parse::<u32>().ok()? + b.parse::<u32>().ok()? }
}
```

Row "type alias `impl Trait`": the alias form, and the associated type form.

<!-- rust-expect: E0658, "`impl Trait` in type aliases is unstable", "`impl Trait` in associated types is unstable" -->
```rust
type Evens = impl Iterator<Item = u32>;

#[define_opaque(Evens)]
fn evens() -> Evens {
    (0..10).step_by(2)
}

struct Odds;

impl IntoIterator for Odds {
    type Item = u32;
    type IntoIter = impl Iterator<Item = u32>;

    fn into_iter(self) -> Self::IntoIter {
        (1..10).step_by(2)
    }
}
```

Row "specialization".

<!-- rust-expect: E0658, "specialization is experimental" -->
```rust
trait Scale {
    fn scale(&self) -> u32;
}

impl<T> Scale for T {
    default fn scale(&self) -> u32 {
        1
    }
}
```

Row "const trait impls": `const trait` and `const impl`.

<!-- rust-expect: E0658, "const trait impls are experimental" -->
```rust
const trait Scale {
    fn scale(&self) -> u32;
}

struct Meters(u32);

const impl Default for Meters {
    fn default() -> Self {
        Meters(0)
    }
}
```

Row "const trait impls": the older spelling `impl const Trait for T` no longer parses.

<!-- rust-expect: "expected a trait, found type" -->
```rust
struct Meters(u32);

impl const Default for Meters {
    fn default() -> Self {
        Meters(0)
    }
}
```

Row "portable SIMD".

<!-- rust-expect: E0658, "use of unstable library feature `portable_simd`" -->
```rust
use std::simd::f32x4;

fn add(a: f32x4, b: f32x4) -> f32x4 {
    a + b
}
```

Row "`f16`, `f128`".

<!-- rust-expect: E0658, "the type `f16` is unstable", "the type `f128` is unstable" -->
```rust
fn widen(x: f16) -> f128 {
    f128::from(x)
}
```

Bullet "allocator API": the stable part. The `Allocator` trait, `Global`, `System`, and the `Box` and `Vec` constructors.

```rust
use std::alloc::{Allocator, Global, System};

fn buffer<A: Allocator>(alloc: A) -> Vec<u8, A> {
    let mut bytes = Vec::with_capacity_in(16, alloc);
    bytes.push(1);
    bytes
}

fn sizes() -> (usize, u32) {
    let bytes = buffer(System);
    let empty: Vec<u8, Global> = Vec::new_in(Global);
    let boxed = Box::new_in(5u32, System);
    (bytes.len() + empty.len(), *boxed)
}
```

Bullet "allocator API": the unstable part. `VecDeque::new_in` and `Rc::new_in`.

<!-- rust-expect: E0658, "use of unstable library feature `allocator_ext`" -->
```rust
use std::alloc::System;
use std::collections::VecDeque;
use std::rc::Rc;

fn queue() -> VecDeque<u8, System> {
    VecDeque::new_in(System)
}

fn shared() -> Rc<u8, System> {
    Rc::new_in(1, System)
}
```

The E0015 sample, "On an older `rust-version` use `OnceLock::get_or_init` (1.70) inside an accessor function". The same table with no `LazyLock`.

```rust
use std::collections::HashMap;
use std::sync::OnceLock;

fn levels() -> &'static HashMap<&'static str, u8> {
    static LEVELS: OnceLock<HashMap<&str, u8>> = OnceLock::new();
    LEVELS.get_or_init(|| HashMap::from([("debug", 0), ("info", 1)]))
}
```

Same sample, the compiler's note: the text that names `LazyLock`.

<!-- rust-expect: E0015, "cannot call non-const associated function" -->
```rust
static NAME: String = String::from("ledger");
```

## Rows a compiled block cannot prove

These stay as recorded runs in the sources fragment: the Cargo and tooling table (`cargo add`, `cargo info`, `build.warnings`, resolver 3, `cargo::unused_dependencies`, `cargo publish --workspace`, the wasm target names), the Cargo script refusal, `-Znext-solver` being refused, and the two error values a slice `get_disjoint_mut` returns at run time.
