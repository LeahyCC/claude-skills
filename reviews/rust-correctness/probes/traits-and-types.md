# Probes for traits-and-types.md

Compiled proofs for the table rows and prose claims of `skills/rust-correctness/resources/traits-and-types.md` that have no checked sample in the skill file. Not shipped to users.

## Error codes

Row "E0046, E0053, E0407", first code: a required item is missing.

<!-- rust-expect: E0046 -->
```rust
struct Countdown(u32);

impl Iterator for Countdown {
    type Item = u32;
}
```

Row "E0046, E0053, E0407", second code: the signature differs from the trait's.

<!-- rust-expect: E0053 -->
```rust
use std::fmt;

struct Celsius(f64);

impl fmt::Display for Celsius {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> String {
        format!("{} C", self.0)
    }
}
```

Row "E0046, E0053, E0407", third code: a method the trait does not have.

<!-- rust-expect: E0407 -->
```rust
use std::fmt;

struct Celsius(f64);

impl fmt::Display for Celsius {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} C", self.0)
    }

    fn to_text(&self) -> String {
        format!("{} C", self.0)
    }
}
```

Row "E0117, E0210", second code: a foreign trait for a bare `T`, in both orders.

<!-- rust-expect: E0210 -->
```rust
use std::fmt;

trait Label {
    fn label(&self) -> String;
}

impl<T: Label> fmt::Display for T {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.label())
    }
}

impl<T> From<T> for Vec<T> {
    fn from(item: T) -> Self {
        vec![item]
    }
}
```

Row "E0038", cause "a generic method".

<!-- rust-expect: E0038 -->
```rust
trait Store {
    fn get<T: Default>(&self, key: &str) -> T;
}

fn first(stores: &[Box<dyn Store>]) -> usize {
    stores.len()
}
```

Row "E0038", cause "a `Sized` supertrait such as `Clone`".

<!-- rust-expect: E0038 -->
```rust
trait Template: Clone {
    fn render(&self) -> String;
}

fn render_all(templates: &[Box<dyn Template>]) -> usize {
    templates.len()
}
```

Row "E0038", causes "an `async fn`" and "a `-> impl Trait` method".

<!-- rust-expect: E0038 -->
```rust
trait Fetch {
    async fn fetch(&self) -> Vec<u8>;
}

trait Rows {
    fn rows(&self) -> impl Iterator<Item = u32>;
}

fn count(fetchers: &[Box<dyn Fetch>], tables: &[Box<dyn Rows>]) -> usize {
    fetchers.len() + tables.len()
}
```

Row "E0369": `+` on a struct, `==` on a struct with no `PartialEq`, and `+` on a generic `T`.

<!-- rust-expect: E0369 -->
```rust
struct Money {
    cents: i64,
}

fn sum(a: Money, b: Money) -> Money {
    a + b
}

fn same(a: &Money, b: &Money) -> bool {
    a == b
}

fn add<T>(a: T, b: T) -> T {
    a + b
}
```

Row "E0369", the three fixes: implement `std::ops::Add`, derive `PartialEq`, add `T: Add<Output = T>`.

```rust
use std::ops::Add;

#[derive(Debug, PartialEq)]
struct Money {
    cents: i64,
}

impl Add for Money {
    type Output = Money;

    fn add(self, other: Money) -> Money {
        Money { cents: self.cents + other.cents }
    }
}

fn sum(a: Money, b: Money) -> Money {
    a + b
}

fn same(a: &Money, b: &Money) -> bool {
    a == b
}

fn add<T: Add<Output = T>>(a: T, b: T) -> T {
    a + b
}
```

## Type annotations needed

Row "E0282, E0283": `collect()` into a binding that is only moved is E0283.

<!-- rust-expect: E0283 -->
```rust
fn lengths(text: &str) {
    let all = text.lines().map(str::len).collect();
    drop(all);
}
```

Row "E0282, E0283": `collect()` followed by a method call is E0282.

<!-- rust-expect: E0282 -->
```rust
fn widest(text: &str) -> usize {
    let lengths = text.lines().map(str::len).collect();
    lengths.into_iter().max().unwrap_or(0)
}
```

Row "E0282, E0283": `Vec::new()` with nothing to pin the element type is E0282.

<!-- rust-expect: E0282 -->
```rust
fn reset() {
    let cache = Vec::new();
    drop(cache);
}
```

Row "E0282, E0283", claim "rustc reported the first one in a function": three ambiguous bindings, and only the first (E0283) is reported.

<!-- rust-expect: E0283 -->
```rust
fn three(text: &str) {
    let all = text.lines().map(str::len).collect();
    let cache = Vec::new();
    drop((all, cache));
}
```

Row "E0282, E0283", claim "none while the function had other type errors": only the E0277 from `?` is reported.

<!-- rust-expect: E0277 -->
```rust
struct ConfigError;

fn port(text: &str) -> Result<u16, ConfigError> {
    let port = text.trim().parse::<u16>()?;
    let all = text.lines().map(str::len).collect();
    Ok(port)
}
```

## The question mark

Row "E0277 `? couldn't convert the error`", fixed by `From`.

```rust
use std::num::ParseIntError;

#[derive(Debug)]
struct ConfigError;

impl From<ParseIntError> for ConfigError {
    fn from(_: ParseIntError) -> Self {
        ConfigError
    }
}

fn port(text: &str) -> Result<u16, ConfigError> {
    Ok(text.trim().parse::<u16>()?)
}
```

Sources fragment claim: with the type on the binding and not on `parse`, the same mistake is E0271.

<!-- rust-expect: E0271 -->
```rust
struct ConfigError;

fn port(text: &str) -> Result<u16, ConfigError> {
    let port: u16 = text.trim().parse()?;
    Ok(port)
}
```

## Common mismatches

Row "`&String` wanted, `&str` given".

<!-- rust-expect: E0308 -->
```rust
fn shout(text: &String) -> String {
    text.to_uppercase()
}

fn loud() -> String {
    shout("hi")
}
```

Row "`&str` for a generic `T: Trait`": deref coercion does not apply to a generic argument, so `&String` is not accepted where `&str` implements the trait (E0277).

<!-- rust-expect: E0277 -->
```rust
trait Keyword {}

impl Keyword for &str {}

fn check(word: impl Keyword) {}

fn run(word: String) {
    check(&word);
}
```

The fix for the block above is `.as_str()`.

```rust
trait Keyword {}

impl Keyword for &str {}

fn check(word: impl Keyword) {}

fn run(word: String) {
    check(word.as_str());
}
```

Row "`Option<&T>` wanted, `&Option<T>` given": `.as_ref()`.

```rust
struct Profile {
    avatar: Option<Vec<u8>>,
}

fn avatar(profile: &Profile) -> Option<&Vec<u8>> {
    profile.avatar.as_ref()
}
```

Rows "`u64` from `u32`" and "`usize` from `u32`, `u64`, `i32`".

```rust
use std::num::TryFromIntError;

fn widen(small: u32) -> u64 {
    u64::from(small)
}

fn index(a: u32, b: u64, c: i32) -> Result<usize, TryFromIntError> {
    Ok(usize::try_from(a)? + usize::try_from(b)? + usize::try_from(c)?)
}
```

Row "`usize` from `u32`": there is no `From`, so `usize::from` on a `u32` is E0277.

<!-- rust-expect: E0277 -->
```rust
fn index(position: u32) -> usize {
    usize::from(position)
}
```

Row "One closure type": two closures that capture are two types (E0308).

<!-- rust-expect: E0308 -->
```rust
fn scale(by: u32, double: bool) -> impl Fn(u32) -> u32 {
    if double { move |n| n * by * 2 } else { move |n| n * by }
}
```

Row "One closure type", the fix: `Box<dyn Fn(..)>`.

```rust
fn scale(by: u32, double: bool) -> Box<dyn Fn(u32) -> u32> {
    if double { Box::new(move |n| n * by * 2) } else { Box::new(move |n| n * by) }
}
```

Row "One closure type", claim "Only closures that capture nothing coerce to `fn` pointers".

```rust
fn pick(double: bool) -> fn(u32) -> u32 {
    if double { |n| n * 2 } else { |n| n + 1 }
}
```

Row "One `impl Trait` return", the enum fix.

```rust
enum Evens {
    All(std::ops::Range<u32>),
    Filtered(std::iter::StepBy<std::ops::Range<u32>>),
}

impl Iterator for Evens {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        match self {
            Evens::All(range) => range.next(),
            Evens::Filtered(steps) => steps.next(),
        }
    }
}

fn numbers(limit: u32, all: bool) -> impl Iterator<Item = u32> {
    if all { Evens::All(0..limit) } else { Evens::Filtered((0..limit).step_by(2)) }
}
```

## Generics, impl Trait or dyn

Row "`fn f(x: impl Trait)`": a turbofish is rejected (E0107).

<!-- rust-expect: E0107 -->
```rust
fn text(source: impl Into<String>) -> String {
    source.into()
}

fn run() -> String {
    text::<&str>("x")
}
```

Row "`fn f<T: Trait>(x: T)`": the caller may name the type.

```rust
fn text<T: Into<String>>(source: T) -> String {
    source.into()
}

fn run() -> String {
    text::<&str>("x")
}
```

Row "`fn f() -> impl Trait`": not allowed as the type of a `let` binding or a field (E0562).

<!-- rust-expect: E0562 -->
```rust
struct Pipeline {
    stage: impl Fn(u32) -> u32,
}

fn run() {
    let step: impl Fn(u32) -> u32 = |n| n + 1;
}
```

Upcasting claim: `Box<dyn Sub>` to `Box<dyn Super>` also coerces (Rust 1.86).

```rust
use std::fmt::Debug;

trait Plugin: Debug {
    fn name(&self) -> &str;
}

fn erase(plugin: Box<dyn Plugin>) -> Box<dyn Debug> {
    plugin
}
```

Upcasting claim: the method that does the same job below Rust 1.86.

```rust
use std::fmt::Debug;

trait Shape: Debug {
    fn area(&self) -> f64;
    fn as_debug(&self) -> &dyn Debug;
}

#[derive(Debug)]
struct Square(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }

    fn as_debug(&self) -> &dyn Debug {
        self
    }
}

fn describe(shape: &dyn Shape) -> &dyn Debug {
    shape.as_debug()
}
```

## Send and Sync across threads

Row "`Rc<T>` cannot be sent between threads safely", with `Rc` alone.

<!-- rust-expect: "Rc<i32>` cannot be sent between threads safely" -->
```rust
use std::rc::Rc;
use std::thread;

fn run() {
    let count = Rc::new(5);
    let worker = thread::spawn(move || println!("{count}"));
    worker.join().expect("worker panicked");
}
```

Row "`RefCell<T>` cannot be shared between threads safely": `Arc` does not make its contents thread safe.

<!-- rust-expect: "RefCell<i32>` cannot be shared between threads safely" -->
```rust
use std::cell::RefCell;
use std::sync::Arc;
use std::thread;

fn run() {
    let count = Arc::new(RefCell::new(5));
    let shared = Arc::clone(&count);
    let worker = thread::spawn(move || *shared.borrow_mut() += 1);
    worker.join().expect("worker panicked");
}
```

Row "`RefCell<T>` ... (also `Cell<T>`)".

<!-- rust-expect: "Cell<i32>` cannot be shared between threads safely" -->
```rust
use std::cell::Cell;
use std::sync::Arc;
use std::thread;

fn run() {
    let count = Arc::new(Cell::new(5));
    let shared = Arc::clone(&count);
    let worker = thread::spawn(move || shared.set(6));
    worker.join().expect("worker panicked");
}
```

Row "`RefCell<T>` ...", fixes "`Arc<RwLock<T>>`" and "an atomic for a counter or flag".

```rust
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, RwLock};
use std::thread;

fn run() -> (u32, usize) {
    let hits = Arc::new(AtomicU32::new(0));
    let names = Arc::new(RwLock::new(vec![String::from("a")]));
    let (worker_hits, worker_names) = (Arc::clone(&hits), Arc::clone(&names));
    let worker = thread::spawn(move || {
        worker_hits.fetch_add(1, Ordering::Relaxed);
        worker_names.write().expect("lock poisoned").push(String::from("b"));
    });
    worker.join().expect("worker panicked");
    (hits.load(Ordering::Relaxed), names.read().expect("lock poisoned").len())
}
```

## Deriving traits

Row "E0277 `the trait bound f64: Eq is not satisfied`": floats are not `Eq` and not `Hash`.

<!-- rust-expect: E0277 -->
```rust
#[derive(PartialEq, Eq)]
struct Score(f64);

#[derive(Hash)]
struct Weight(f64);
```

Row "E0599 on `.clone()` of a `Handle<Conn>`": the derive added `T: Clone`.

<!-- rust-expect: E0599 -->
```rust
use std::sync::Arc;

struct Conn;

#[derive(Clone)]
struct Handle<T> {
    inner: Arc<T>,
}

fn share(handle: Handle<Conn>) -> Handle<Conn> {
    handle.clone()
}
```

The same row: through a reference, `.clone()` copies the reference, and the mismatch is E0308.

<!-- rust-expect: E0308 -->
```rust
use std::sync::Arc;

struct Conn;

#[derive(Clone)]
struct Handle<T> {
    inner: Arc<T>,
}

fn share(handle: &Handle<Conn>) -> Handle<Conn> {
    handle.clone()
}
```

The same row, the fix: a hand-written impl with no bound.

```rust
use std::sync::Arc;

struct Conn;

struct Handle<T> {
    inner: Arc<T>,
}

impl<T> Clone for Handle<T> {
    fn clone(&self) -> Self {
        Handle { inner: Arc::clone(&self.inner) }
    }
}

fn share(handle: &Handle<Conn>) -> Handle<Conn> {
    handle.clone()
}
```

Error codes row "E0599", and the sources fragment claim: with the map type inferred, a key with no `Hash + Eq` is E0277, not E0599.

<!-- rust-expect: E0277 -->
```rust
use std::collections::HashMap;

struct Token(String);

fn seen(token: Token) -> HashMap<Token, u32> {
    let mut counts = HashMap::new();
    counts.insert(token, 1);
    counts
}
```

## Conversions

Every row of the table: `From`, `TryFrom`, `FromStr`, `AsRef`, `Borrow`.

```rust
use std::collections::HashMap;
use std::fs::File;
use std::io;
use std::path::Path;
use std::str::FromStr;

struct Port(u16);

impl From<u16> for Port {
    fn from(number: u16) -> Self {
        Port(number)
    }
}

struct Percent(u8);

impl TryFrom<u8> for Percent {
    type Error = String;

    fn try_from(value: u8) -> Result<Self, Self::Error> {
        if value <= 100 { Ok(Percent(value)) } else { Err(format!("{value} is over 100")) }
    }
}

impl FromStr for Percent {
    type Err = String;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let value: u8 = text.trim_end_matches('%').parse().map_err(|_| format!("{text} is not a number"))?;
        Percent::try_from(value)
    }
}

fn open(path: impl AsRef<Path>) -> io::Result<File> {
    File::open(path)
}

fn convert(scores: &HashMap<String, u32>) -> Result<(Port, Percent, Option<u32>), String> {
    let port: Port = 8080.into();
    let half = "50%".parse::<Percent>()?;
    Ok((port, half, scores.get("key").copied()))
}
```

## Rows added after review

Error codes row "E0277 `the size for values of type ... cannot be known at compilation time`": a bare `[u8]` and a bare `dyn Trait` taken by value.

<!-- rust-expect: E0277, "cannot be known at compilation time" -->
```rust
use std::fmt::Display;

fn checksum(bytes: [u8]) -> u32 {
    bytes.iter().map(|b| u32::from(*b)).sum()
}

fn label(item: dyn Display) -> String {
    item.to_string()
}
```

Same row, the fix: a reference to the unsized type, or the owning type.

```rust
use std::fmt::Display;

fn checksum(bytes: &[u8]) -> u32 {
    bytes.iter().map(|b| u32::from(*b)).sum()
}

fn label(item: &dyn Display) -> String {
    item.to_string()
}

fn owned(bytes: Vec<u8>, item: Box<dyn Display>) -> (usize, String) {
    (bytes.len(), item.to_string())
}
```

Section "Exhaustive matches": a `match` that misses a variant is E0004.

<!-- rust-expect: E0004 -->
```rust
enum Payment {
    Pending,
    Paid,
    Refunded,
}

fn is_settled(payment: &Payment) -> bool {
    match payment {
        Payment::Pending => false,
        Payment::Paid => true,
    }
}
```

Same section, "Use a wildcard when: the enum is `#[non_exhaustive]` and comes from another crate". `std::io::ErrorKind` is one, and a match on it without a wildcard is E0004.

<!-- rust-expect: E0004 -->
```rust
use std::io::ErrorKind;

fn is_missing(kind: ErrorKind) -> bool {
    match kind {
        ErrorKind::NotFound => true,
        ErrorKind::PermissionDenied => false,
    }
}
```
