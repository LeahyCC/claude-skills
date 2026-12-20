# Probes for edition-2024.md

Compiled proofs for the table rows of `skills/rust-correctness/resources/edition-2024.md` that have no checked sample in the skill file. Not shipped to users.

## Hard errors

Rows "extern", "unsafe attribute", "set_var", "unsafe fn" and "impl Trait caller": the combined old-habits sample compiles clean on 2021.

<!-- rust-edition: 2021 -->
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

The fixed version of that sample also compiles clean on 2021. This backs the "Compiles" cells for `unsafe extern`, `safe fn`, `#[unsafe(attr)]` and `use<..>` in the edition or compiler table.

<!-- rust-edition: 2021 -->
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

Row "unsafe attribute": `export_name` and `link_section` compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
#[export_name = "plugin_name"]
pub extern "C" fn name() -> u32 {
    2
}

#[link_section = ".plugdata"]
static DATA: u32 = 3;
```

Row "unsafe attribute": the same two attributes are errors on 2024.

<!-- rust-expect: "unsafe attribute used without unsafe" -->
```rust
#[export_name = "plugin_name"]
pub extern "C" fn name() -> u32 {
    2
}

#[link_section = ".plugdata"]
static DATA: u32 = 3;
```

Row "set_var": `remove_var` is E0133 on 2024 as well.

<!-- rust-expect: E0133 -->
```rust
fn reset() {
    std::env::remove_var("APP_MODE");
}
```

Rows "let (a, mut b)", "Some(ref s)" and "Some(&n)": all three patterns compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
fn bump(pair: &(u32, u32)) -> u32 {
    let (a, mut b) = pair;
    b += 1;
    *a + b
}

fn name_len(name: &Option<String>) -> usize {
    match name {
        Some(ref s) => s.len(),
        None => 0,
    }
}

fn value(slot: &Option<&u32>) -> u32 {
    match slot {
        Some(&n) => n,
        None => 0,
    }
}
```

Rows "let (a, mut b)", "Some(ref s)" and "Some(&n)": the three messages on 2024.

<!-- rust-expect: "cannot mutably bind by value within an implicitly-borrowing pattern", "cannot explicitly borrow within an implicitly-borrowing pattern", "cannot explicitly dereference within an implicitly-borrowing pattern" -->
```rust
fn bump(pair: &(u32, u32)) -> u32 {
    let (a, mut b) = pair;
    b += 1;
    *a + b
}

fn name_len(name: &Option<String>) -> usize {
    match name {
        Some(ref s) => s.len(),
        None => 0,
    }
}

fn value(slot: &Option<&u32>) -> u32 {
    match slot {
        Some(&n) => n,
        None => 0,
    }
}
```

Rows "let (a, mut b)", "Some(ref s)" and "Some(&n)": the fixes in the table compile on 2024.

```rust
fn bump(pair: &(u32, u32)) -> u32 {
    let &(a, mut b) = pair;
    b += 1;
    a + b
}

fn name_len(name: &Option<String>) -> usize {
    match name {
        Some(s) => s.len(),
        None => 0,
    }
}

fn value(slot: &Option<&u32>) -> u32 {
    if let &Some(&n) = slot { n } else { 0 }
}

fn value_or_zero(slot: &Option<&u32>) -> u32 {
    match *slot {
        Some(&n) => n,
        None => 0,
    }
}
```

Row "gen": a function and a method call named `gen` compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
struct Dice;

impl Dice {
    fn gen(&self) -> u32 {
        4
    }
}

fn gen() -> u32 {
    Dice.gen()
}
```

Row "gen": a function named `gen` on 2024.

<!-- rust-expect: "expected identifier, found reserved keyword `gen`" -->
```rust
fn gen() -> u32 {
    4
}
```

Row "gen": `r#gen` as a definition and as a call compiles on 2024.

```rust
struct Dice;

impl Dice {
    fn r#gen(&self) -> u32 {
        4
    }
}

fn roll(dice: &Dice) -> u32 {
    dice.r#gen()
}
```

Row "static mut": a warning on 2021. The block compiles.

<!-- rust-edition: 2021 -->
<!-- rust-expect: static_mut_refs -->
```rust
static mut COUNTER: u32 = 0;

fn read() -> u32 {
    // SAFETY: only for the probe. Nothing writes `COUNTER`.
    let counter = unsafe { &COUNTER };
    *counter
}
```

Row "static mut": an error on 2024, with the message in the table.

<!-- rust-expect: static_mut_refs, "creating a shared reference to mutable static" -->
```rust
static mut COUNTER: u32 = 0;

fn read() -> u32 {
    // SAFETY: only for the probe. Nothing writes `COUNTER`.
    let counter = unsafe { &COUNTER };
    *counter
}
```

Row "static mut": the fix, an immutable static holding an atomic.

```rust
use std::sync::atomic::{AtomicU32, Ordering};

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn read() -> u32 {
    COUNTER.load(Ordering::Relaxed)
}
```

Row "block tail borrow": compiles clean on 2021.

<!-- rust-edition: 2021 -->
```rust
fn digits() -> usize {
    { &String::from("1234") }.len()
}
```

Row "block tail borrow": E0716 on 2024.

<!-- rust-expect: E0716 -->
```rust
fn digits() -> usize {
    { &String::from("1234") }.len()
}
```

Row "block tail borrow": the fix compiles on 2024.

```rust
fn digits() -> usize {
    let text = { String::from("1234") };
    text.len()
}
```

Row "boxed_slice.into_iter()": on 2021 the items are `&u32`, and the lint `boxed_slice_into_iter` warns. The block compiles.

<!-- rust-edition: 2021 -->
<!-- rust-expect: boxed_slice_into_iter -->
```rust
struct Samples {
    values: Box<[u32]>,
}

fn total(samples: Samples) -> u32 {
    let mut sum = 0;
    for value in samples.values.into_iter() {
        sum += *value;
    }
    sum
}
```

Row "boxed_slice.into_iter()": on 2024 the items are `u32`, so the dereference is E0614.

<!-- rust-expect: E0614 -->
```rust
struct Samples {
    values: Box<[u32]>,
}

fn total(samples: Samples) -> u32 {
    let mut sum = 0;
    for value in samples.values.into_iter() {
        sum += *value;
    }
    sum
}
```

Row "boxed_slice.into_iter()": `.iter()` compiles on 2024.

```rust
struct Samples {
    values: Box<[u32]>,
}

fn total(samples: &Samples) -> u32 {
    let mut sum = 0;
    for value in samples.values.iter() {
        sum += *value;
    }
    sum
}
```

Row "own trait method named poll or into_future": both calls compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
trait Job {
    fn into_future(self) -> u32;
    fn poll(&self) -> u32;
}

impl<T> Job for T {
    fn into_future(self) -> u32 {
        7
    }
    fn poll(&self) -> u32 {
        8
    }
}

fn start() -> u32 {
    let job = async {};
    job.into_future()
}

fn check() -> u32 {
    std::pin::pin!(async {}).poll()
}
```

Row "own trait method named poll or into_future": `into_future` is E0034 on 2024.

<!-- rust-expect: E0034 -->
```rust
trait Job {
    fn into_future(self) -> u32;
}

impl<T> Job for T {
    fn into_future(self) -> u32 {
        7
    }
}

fn start() -> u32 {
    let job = async {};
    job.into_future()
}
```

Row "own trait method named poll or into_future": the Edition Guide's own `poll` example picks `Future::poll` on 2024 and fails with E0061.

<!-- rust-expect: E0061 -->
```rust
trait MyPoller {
    fn poll(&self) {
        println!("polling");
    }
}

impl<T> MyPoller for T {}

fn check() {
    core::pin::pin!(async {}).poll();
}
```

Row "own trait method named poll or into_future": the fully qualified calls compile on 2024.

```rust
trait Job {
    fn into_future(self) -> u32;
    fn poll(&self) -> u32;
}

impl<T> Job for T {
    fn into_future(self) -> u32 {
        7
    }
    fn poll(&self) -> u32 {
        8
    }
}

fn start() -> u32 {
    let job = async {};
    <_ as Job>::into_future(job)
}

fn check() -> u32 {
    <_ as Job>::poll(&std::pin::pin!(async {}))
}
```

Row "reserved syntax": both forms compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
macro_rules! count {
    ($a:tt) => {
        1
    };
    ($a:tt $b:tt $c:tt) => {
        3
    };
}

fn counts() -> (u32, u32) {
    (count!(#"x"#), count!(###))
}
```

Row "reserved syntax": `#"x"#` on 2024.

<!-- rust-expect: "invalid string literal" -->
```rust
macro_rules! count {
    ($a:tt) => {
        1
    };
    ($a:tt $b:tt $c:tt) => {
        3
    };
}

fn counts() -> u32 {
    count!(#"x"#)
}
```

Row "reserved syntax": `###` on 2024. The second message follows from the first.

<!-- rust-expect: "reserved multi-hash token is forbidden", "unexpected end of macro invocation" -->
```rust
macro_rules! count {
    ($a:tt) => {
        1
    };
    ($a:tt $b:tt $c:tt) => {
        3
    };
}

fn counts() -> u32 {
    count!(###)
}
```

Row "reserved syntax": spaces between the tokens compile on 2024.

```rust
macro_rules! count {
    ($a:tt) => {
        1
    };
    ($a:tt $b:tt $c:tt) => {
        3
    };
}

fn counts() -> (u32, u32) {
    (count!(# "x" #), count!(# # #))
}
```

## Silent behaviour changes

Row "tail expression": a `RefCell` borrow in a tail expression outlives the local on 2021 (E0597).

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0597 -->
```rust
use std::cell::RefCell;

fn name_len() -> usize {
    let name = RefCell::new(String::from("ferris"));
    name.borrow().len()
}
```

Row "tail expression": the same code compiles on 2024, because the temporary drops before `name`.

```rust
use std::cell::RefCell;

fn name_len() -> usize {
    let name = RefCell::new(String::from("ferris"));
    name.borrow().len()
}
```

Row "`$e:expr`": on 2021 `const { .. }` skips the `expr` arm and takes the second, which is a `&str`, so the `u8` annotation is E0308.

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0308 -->
```rust
macro_rules! pick {
    ($e:expr) => {
        1u8
    };
    (const $e:expr) => {
        "second arm"
    };
}

fn picked() -> u8 {
    pick!(const { 1 + 1 })
}
```

Row "`$e:expr`": on 2024 the first arm matches, so the same code compiles.

```rust
macro_rules! pick {
    ($e:expr) => {
        1u8
    };
    (const $e:expr) => {
        "second arm"
    };
}

fn picked() -> u8 {
    pick!(const { 1 + 1 })
}
```

Row "`$e:expr`": `expr_2021` keeps the 2021 matching on 2024, so the second arm wins again.

<!-- rust-expect: E0308 -->
```rust
macro_rules! pick {
    ($e:expr_2021) => {
        1u8
    };
    (const $e:expr_2021) => {
        "second arm"
    };
}

fn picked() -> u8 {
    pick!(const { 1 + 1 })
}
```

## Edition 2024 or only a newer compiler

Row "Future and IntoFuture with no use": E0405 on 2021.

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0405 -->
```rust
fn checked<F: Future<Output = u32>>(future: F) -> F {
    future
}
```

Row "Future and IntoFuture with no use": compiles on 2024.

```rust
fn checked<F: Future<Output = u32>>(future: F) -> F {
    future
}
```

Row "async closures": compile clean on 2021.

<!-- rust-edition: 2021 -->
```rust
async fn twice(f: impl AsyncFn(u32) -> u32) -> u32 {
    f(1).await + f(2).await
}

fn start() -> impl std::future::Future<Output = u32> {
    twice(async |n| n + 1)
}
```

Row "`$e:expr_2021`": compiles clean on 2021.

<!-- rust-edition: 2021 -->
```rust
macro_rules! double {
    ($e:expr_2021) => {
        $e * 2
    };
}

fn four() -> u32 {
    double!(2)
}
```

Row "gen blocks": on 2021 `gen` is not a keyword, so a `gen` block does not parse as one.

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0422 -->
```rust
fn evens() -> impl Iterator<Item = u32> {
    gen {}
}
```

## Changed after the edition shipped

Row "never type fallback": E0277 on 2024 too. The 2021 block is in the skill file.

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

Row "never type fallback": naming the type compiles on 2021.

<!-- rust-edition: 2021 -->
```rust
fn load<T: Default>() -> Result<T, String> {
    Ok(T::default())
}

fn run() -> Result<(), String> {
    load::<()>()?;
    Ok(())
}
```

Row "missing fragment specifier": an error on 2021.

<!-- rust-edition: 2021 -->
<!-- rust-expect: "missing fragment specifier" -->
```rust
macro_rules! unit {
    () => {};
    ($name) => {};
}

unit!();
```

## Rows a compiled block cannot prove

These stay as recorded runs in the sources fragment: the `Cargo.toml` key names, the `rust-version` and edition refusal, resolver 3, inherited `default-features`, the `cargo fix --edition` run, and the three runtime results (the `RefCell` panic, the drop order, which macro arm runs). `CommandExt::before_exec` exists on Unix only, so it has no block here.
