# Traits and types

The names resolve and the types do not line up: a trait bound is not met, one type is given where another is wanted, or the compiler cannot infer a type. This file maps each error to its usual cause and fix. Unresolved names and methods that do not exist are in [names-and-paths.md](./names-and-paths.md).

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Error codes
- Reading a long E0277
- Common mismatches
- Exhaustive matches
- Generics, impl Trait or dyn
- Send and Sync across threads
- The orphan rule
- Deriving traits
- Conversions
- Checklist

## Error codes

| Code and message | Usual cause | Fix |
| --- | --- | --- |
| E0277 `the trait bound T: Trait is not satisfied`, `T doesn't implement Trait` | A value is used where a trait is required, and its type, or a type inside it, has no impl | Read the note chain to the innermost type (next section). Derive or implement there, or pass another type |
| E0277 `? couldn't convert the error to E` | No `From<ThatError> for E` | Implement `From`, or `map_err`. See [errors-and-panics.md](./errors-and-panics.md) |
| E0277 `cannot be sent between threads safely`, `cannot be shared between threads safely` | `Rc`, `RefCell` or `Cell` reaches another thread | [Send and Sync](#send-and-sync-across-threads) |
| E0308 `mismatched types` | `expected X, found Y`. Read both types before editing | [Common mismatches](#common-mismatches) |
| E0599 `the method exists ... but its trait bounds were not satisfied` | The method comes from an impl with bounds the type does not meet: `HashMap::insert` when the key lacks `Hash + Eq`, `.clone()` on a `derive(Clone)` generic | The note lists the missing bounds. Meet them on the inner type, or write the impl by hand |
| E0282, E0283 `type annotations needed` | A generic return type that nothing pins down: `collect`, `parse`, `sum`, `into`, `Default::default()`, `Vec::new()` | Annotate the binding or use a turbofish. On 1.100.1 rustc reported the first one in a function, and none while the function had other type errors |
| E0277 `the size for values of type [u8] cannot be known at compilation time` (also `str`, `dyn Trait`) | An unsized type is used by value, most often as a parameter | Put it behind a pointer (`&[u8]`, `&str`, `&dyn Trait`, `Box<dyn Trait>`) or use the owning type (`Vec<u8>`, `String`) |
| E0004 `non-exhaustive patterns: X not covered` | A `match` misses a case, most often after someone added a variant | Name the missing variant. A `_` arm hides the next one too: [Exhaustive matches](#exhaustive-matches) |
| E0038 `the trait is not dyn compatible` | `dyn Trait` on a trait with a generic method, a method returning `Self`, an `async fn`, a `-> impl Trait` method, or a `Sized` supertrait such as `Clone`. The Reference notes this was formerly called object safety | `where Self: Sized` on that method, split the trait, or use generics |
| E0117, E0210 | The orphan rule: a foreign trait on a foreign type (E0117), or on a bare `T` (E0210) | [The orphan rule](#the-orphan-rule) |
| E0369 `binary operation cannot be applied`, `cannot add` | An operator on a type without the operator trait: `==` with no `PartialEq`, `a + b` on a generic `T` | Derive `PartialEq`. Add `T: Add<Output = T>`. Implement `std::ops::Add` |
| E0046, E0053, E0407 | An `impl Trait for T` that does not match the trait: an item is missing, a signature differs, or a method is not in the trait | Copy the signatures from the trait definition in the locked version, see [names-and-paths.md](./names-and-paths.md) |

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), [Traits, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/traits.html)

## Reading a long E0277

FAIL. `Job` has no `Debug`, two wrappers inside the value that needs it (E0277):

<!-- rust-expect: E0277 -->
```rust
use std::fmt::Debug;

struct Job {
    id: u32,
}

fn log_all<T: Debug>(items: T) {
    println!("{items:?}");
}

fn run() {
    log_all(vec![Some(Job { id: 1 })]);
}
```

The diagnostic on 1.100.1, with location and gutter lines removed:

```text
error[E0277]: `Job` doesn't implement `Debug`
12 |     log_all(vec![Some(Job { id: 1 })]);
   |     ------- ^^^^^^^^^^^^^^^^^^^^^^^^^ the trait `Debug` is not implemented for `Job`
   |     required by a bound introduced by this call
   = note: required for `Option<Job>` to implement `Debug`
   = note: required for `Vec<Option<Job>>` to implement `Debug`
note: required by a bound in `log_all`
 7 | fn log_all<T: Debug>(items: T) {
   |               ^^^^^ required by this bound in `log_all`
help: consider annotating `Job` with `#[derive(Debug)]`
```

- The first line names the innermost type that lacks the trait. That is the real cause.
- Each `required for ... to implement` line is one wrapper further out. `required by this bound in` points at the signature that asks for the trait.
- Fix one end: give the innermost type the trait, or stop asking for it. Do not patch the middle.
- `the following other types implement trait` lists candidates. It is not an instruction.

PASS. The innermost type gets the trait, as the `help:` says:

```rust
use std::fmt::Debug;

#[derive(Debug)]
struct Job {
    id: u32,
}

fn log_all<T: Debug>(items: T) {
    println!("{items:?}");
}

fn run() {
    log_all(vec![Some(Job { id: 1 })]);
}
```

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html)

## Common mismatches

| Wanted | Have | Fix | Why |
| --- | --- | --- | --- |
| `&str` | `&String` | Nothing. `&name` coerces | Deref coercion works where the target type is written: arguments, typed `let`, returns, fields |
| `&String` | `&str` | Change the parameter to `&str` | Nothing coerces from `str` up to `String` |
| `&str` in a `match` arm, or for a generic `T: Trait` | `String` | `.as_str()` | No target type is written there, so nothing coerces |
| `Option<&str>`, `Option<&T>` | `&Option<String>`, `&Option<T>` | `.as_deref()`, `.as_ref()` | Coercion does not reach inside `Option` |
| `String` | `&str` | `.to_owned()` or `String::from` | No coercion exists, and it allocates. Judgement: store `String` in structs, take `&str` in parameters |
| `u64` | `u32` | `u64::from(n)` | Lossless, so `From` exists |
| `usize` | `u32`, `u64`, `i32` | `usize::try_from(n)?` | It can fail, so `TryFrom`. `as` truncates silently, see [escape-hatches.md](./escape-hatches.md) |
| One `impl Trait` return | Two concrete types | `Box<dyn Trait>`, or an enum | Every return must be the same type |
| One closure type | Two closures | `Box<dyn Fn(..)>` | Each closure has its own type (E0308). Only closures that capture nothing coerce to `fn` pointers |

FAIL. Mismatches from the table (E0308, and E0277 for the index), `?` with no `From` (E0277), then two inference failures (E0282, E0283):

<!-- rust-expect: E0308, E0277, E0282, E0283 -->
```rust
use std::io;

fn mismatches(name: String, nick: &Option<String>, bytes: &[u8], at: &str) -> io::Result<u64> {
    let loud: &String = "hi";
    let short: Option<&str> = nick;
    let owned: String = "guest";
    let is_admin = matches!(name, "admin");
    let index = at.parse::<u32>()?;
    let first = bytes[index];
    Ok(loud.len())
}

fn evens(limit: u32, all: bool) -> impl Iterator<Item = u32> {
    if all { 0..limit } else { (0..limit).filter(|n| n % 2 == 0) }
}

fn widest(text: &str) -> usize {
    let lengths = text.lines().map(str::len).collect();
    lengths.into_iter().max().unwrap_or(0)
}

fn over_budget(prices: &[u32]) -> bool {
    prices.iter().sum() > 100
}
```

PASS. The same code with each fix. `map_err` is the local fix for `?`, and `io::Error::other` needs Rust 1.74:

```rust
use std::io;

fn mismatches(name: String, nick: &Option<String>, bytes: &[u8], at: &str) -> io::Result<u64> {
    let loud: &str = &name;
    let short: Option<&str> = nick.as_deref();
    let owned: String = "guest".to_owned();
    let is_admin = matches!(name.as_str(), "admin");
    let index = at.parse::<u32>().map_err(io::Error::other)?;
    let first = bytes.get(usize::try_from(index).map_err(io::Error::other)?);
    u64::try_from(loud.len()).map_err(io::Error::other)
}

fn evens(limit: u32, all: bool) -> Box<dyn Iterator<Item = u32>> {
    if all { Box::new(0..limit) } else { Box::new((0..limit).filter(|n| n % 2 == 0)) }
}

fn widest(text: &str) -> usize {
    let lengths: Vec<usize> = text.lines().map(str::len).collect();
    lengths.into_iter().max().unwrap_or(0)
}

fn over_budget(prices: &[u32]) -> bool {
    prices.iter().sum::<u32>() > 100
}
```

Source: [Type coercions, The Rust Reference](https://doc.rust-lang.org/stable/reference/type-coercions.html), [std::string::String](https://doc.rust-lang.org/stable/std/string/struct.String.html), [std::option::Option](https://doc.rust-lang.org/stable/std/option/enum.Option.html), [std::iter::Iterator](https://doc.rust-lang.org/stable/std/iter/trait.Iterator.html), [Closure types, The Rust Reference](https://doc.rust-lang.org/stable/reference/types/closure.html)

## Exhaustive matches

FAIL. For E0004 the compiler's `help:` offers "a match arm with a wildcard pattern or an explicit pattern". The wildcard arm compiles. It will also compile for the next variant anybody adds, and charge it no fee without a word. Only `clippy::wildcard_enum_match_arm` (`restriction`, allow by default) reports it:

<!-- rust-expect: clippy::wildcard_enum_match_arm -->
```rust
#![warn(clippy::wildcard_enum_match_arm)]
enum Payment {
    Pending,
    Paid,
    Refunded,
}

fn fee_cents(payment: &Payment) -> u32 {
    match payment {
        Payment::Paid => 30,
        _ => 0,
    }
}
```

PASS. Every variant is named, so a new variant is E0004 at this `match` again and somebody has to decide:

```rust
enum Payment {
    Pending,
    Paid,
    Refunded,
}

fn fee_cents(payment: &Payment) -> u32 {
    match payment {
        Payment::Paid => 30,
        Payment::Pending | Payment::Refunded => 0,
    }
}
```

Use a wildcard when: the enum is `#[non_exhaustive]` and comes from another crate (the compiler demands one, as with `std::io::ErrorKind`), or the value is an integer or a string and "anything else" really is one case.
Not when: the enum is yours, or the wildcard arm is `unreachable!()` or a default that hides a case nobody thought about. Judgement: this pair of rules.

Source: [Error code E0004](https://doc.rust-lang.org/stable/error_codes/E0004.html), [Type system attributes, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/type_system.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## Generics, impl Trait or dyn

| Form | Cost | Limits |
| --- | --- | --- |
| A concrete type | None | One type |
| `fn f<T: Trait>(x: T)` | Static dispatch. One compiled copy per type used | The caller picks `T` and may write `f::<u32>(x)` |
| `fn f(x: impl Trait)` | The same as a generic | The caller cannot name the type: a turbofish is rejected. Changing between this and `<T>` can break callers |
| `fn f() -> impl Trait` | Static dispatch, no allocation | The function picks one concrete type for every return. Not allowed in `let`, fields or type aliases. In edition 2024 it captures every generic parameter in scope, see [edition-2024.md](./edition-2024.md) |
| `&dyn Trait`, `Box<dyn Trait>` | A lookup at run time on every call, no inlining. `Box` allocates | The trait must be dyn compatible. Allows mixed types in one collection |

Judgement: do not add a trait that has one implementation, or a generic parameter that has one caller. Write the concrete type, and extract the trait when the second implementation arrives. Microsoft's Pragmatic Rust Guidelines give a matching order for library APIs (M-DI-HIERARCHY): concrete types, then generics, then `dyn Trait`.

FAIL. `scaled` returns `Self`, so `dyn Shape` is not allowed (E0038):

<!-- rust-expect: E0038 -->
```rust
trait Shape {
    fn area(&self) -> f64;
    fn scaled(&self, by: f64) -> Self;
}

fn total(shapes: &[Box<dyn Shape>]) -> f64 {
    shapes.iter().map(|shape| shape.area()).sum()
}
```

PASS. `where Self: Sized` takes one method out of the `dyn` API, so `dyn Shape` is allowed. `describe` also upcasts to a supertrait, which needs Rust 1.86. Check `rust-version` in `Cargo.toml`. Below 1.86, add a method `fn as_debug(&self) -> &dyn Debug` to the trait instead:

```rust
use std::fmt::Debug;

trait Shape: Debug {
    fn area(&self) -> f64;
    fn scaled(&self, by: f64) -> Self
    where
        Self: Sized;
}

fn describe(shape: &dyn Shape) -> &dyn Debug {
    shape
}
```

Source: [Impl trait types, The Rust Reference](https://doc.rust-lang.org/stable/reference/types/impl-trait.html), [Traits, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/traits.html), [Using Trait Objects to Abstract over Shared Behavior, The Rust Programming Language](https://doc.rust-lang.org/stable/book/ch18-02-trait-objects.html), [Type coercions, The Rust Reference](https://doc.rust-lang.org/stable/reference/type-coercions.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html), [Pragmatic Rust Guidelines, Microsoft](https://microsoft.github.io/rust-guidelines/guidelines/libs/ux/index.html)

## Send and Sync across threads

`thread::spawn` needs a `Send` closure. Every value the closure captures must be `Send`, and a shared reference is `Send` only if the value is `Sync`.

| Message (E0277) | Cause | Fix |
| --- | --- | --- |
| `Rc<T> cannot be sent between threads safely` | The count in `Rc` is not atomic | `Arc<T>` |
| `RefCell<T> cannot be shared between threads safely` (also `Cell<T>`) | Interior mutability with no lock. `Arc` does not make its contents thread safe | `Arc<Mutex<T>>` or `Arc<RwLock<T>>`. An atomic for a counter or flag |

FAIL. `Rc<RefCell<u32>>` moved into a thread (E0277):

<!-- rust-expect: E0277 -->
```rust
use std::cell::RefCell;
use std::rc::Rc;
use std::thread;

fn count_in_background() -> u32 {
    let hits = Rc::new(RefCell::new(0));
    let worker_hits = Rc::clone(&hits);
    let worker = thread::spawn(move || *worker_hits.borrow_mut() += 1);
    worker.join().expect("worker panicked");
    *hits.borrow()
}
```

PASS. `Arc` for the shared owner, `Mutex` for the mutation:

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn count_in_background() -> u32 {
    let hits = Arc::new(Mutex::new(0));
    let worker_hits = Arc::clone(&hits);
    let worker = thread::spawn(move || *worker_hits.lock().expect("lock poisoned") += 1);
    worker.join().expect("worker panicked");
    *hits.lock().expect("lock poisoned")
}
```

Not when: the data stays on one thread. `Rc<RefCell<T>>` is correct there and cheaper. Which sharing tool to pick is in [ownership-and-lifetimes.md](./ownership-and-lifetimes.md). `Send` errors on futures are in [async.md](./async.md).

Source: [std::marker::Send](https://doc.rust-lang.org/stable/std/marker/trait.Send.html), [std::marker::Sync](https://doc.rust-lang.org/stable/std/marker/trait.Sync.html), [std::sync::Arc](https://doc.rust-lang.org/stable/std/sync/struct.Arc.html)

## The orphan rule

An `impl Trait for Type` is allowed only when the trait or the type is defined in the current crate. A bare type parameter does not count as local, so `impl<T: MyTrait> Display for T` fails too (E0210).

FAIL. `Display` and `Vec` are both foreign (E0117):

<!-- rust-expect: E0117 -->
```rust
use std::fmt;

impl fmt::Display for Vec<u8> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} bytes", self.len())
    }
}
```

PASS. A newtype is a local type, so the impl is allowed:

```rust
use std::fmt;

struct Payload(Vec<u8>);

impl fmt::Display for Payload {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} bytes", self.0.len())
    }
}
```

Use when: you need a foreign trait on a foreign type.
Not when: the trait is yours. Then implement it on the foreign type directly.

Source: [Implementations, The Rust Reference](https://doc.rust-lang.org/stable/reference/items/implementations.html)

## Deriving traits

`#[derive(Trait)]` works only when every field implements `Trait`. On a generic type it also adds a `T: Trait` bound to the impl, whether or not a field needs it.

| Symptom | Cause | Fix |
| --- | --- | --- |
| E0277 `the trait bound Token: Clone is not satisfied`, pointing into a derive | A field's type lacks the trait | Derive it on the field's type if it is yours. If not, a newtype or a hand-written impl |
| E0369 inside `derive(PartialEq)` | A field's type has no `==` | The same |
| E0277 `the trait bound f64: Eq is not satisfied` | Floats are not `Eq` or `Hash` | Do not derive `Eq` or `Hash` there. Key on an integer |
| E0599 on `.clone()` of a `Handle<Conn>` with `#[derive(Clone)] struct Handle<T> { inner: Arc<T> }`. Through `&Handle<Conn>` it is E0308, because `.clone()` copies the reference instead | The derive wrote `impl<T: Clone> Clone for Handle<T>`, and `Conn` is not `Clone` | Write `impl<T> Clone for Handle<T>` by hand, with no bound |

FAIL. A field that is not `Clone` or `PartialEq` (E0277, E0369), and a map key that is not `Hash + Eq` (E0599):

<!-- rust-expect: E0277, E0369, E0599 -->
```rust
use std::collections::HashMap;

struct Token(String);

#[derive(Clone, PartialEq)]
struct Session {
    token: Token,
}

fn seen(token: Token) -> HashMap<Token, u32> {
    let mut counts: HashMap<Token, u32> = HashMap::new();
    counts.insert(token, 1);
    counts
}
```

PASS. The derives go on `Token`, the field's type. Nothing else changes:

```rust
use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
struct Token(String);

#[derive(Clone, PartialEq)]
struct Session {
    token: Token,
}

fn seen(token: Token) -> HashMap<Token, u32> {
    let mut counts: HashMap<Token, u32> = HashMap::new();
    counts.insert(token, 1);
    counts
}
```

The Rust API Guidelines advise that public types implement `Debug` (C-DEBUG) and the common traits that fit them: `Clone`, `Eq`, `PartialEq`, `Ord`, `PartialOrd`, `Hash`, `Default`, `Copy`, `Display` (C-COMMON-TRAITS). That is advice for public library types, not a rule for every struct.

Source: [Derive, The Rust Reference](https://doc.rust-lang.org/stable/reference/attributes/derive.html), [std::clone::Clone](https://doc.rust-lang.org/stable/std/clone/trait.Clone.html), [Derivable Traits, The Rust Programming Language](https://doc.rust-lang.org/stable/book/appendix-03-derivable-traits.html), [Rust API Guidelines checklist](https://rust-lang.github.io/api-guidelines/checklist.html)

## Conversions

| Need | Implement | The caller writes |
| --- | --- | --- |
| A conversion that cannot fail and takes ownership | `From<A> for B`, not `Into`: std provides `Into` from it (API Guidelines C-CONV-TRAITS) | `B::from(a)` or `a.into()`. `?` uses it for errors |
| A conversion that can fail | `TryFrom<A> for B` | `B::try_from(a)?`, such as `u8::try_from(n)?` |
| Parsing text | `FromStr for B` | `text.parse::<B>()?` |
| A cheap borrow as another type | `AsRef<T>` | `fn open(path: impl AsRef<Path>)` |
| A borrowed form that hashes, compares and orders the same | `Borrow<T>` | `map.get("key")` on a `HashMap<String, V>` |

Source: [std::convert](https://doc.rust-lang.org/stable/std/convert/index.html), [std::borrow::Borrow](https://doc.rust-lang.org/stable/std/borrow/trait.Borrow.html), [std::str::FromStr](https://doc.rust-lang.org/stable/std/str/trait.FromStr.html), [Rust API Guidelines checklist](https://rust-lang.github.io/api-guidelines/checklist.html)

## Checklist

- [ ] For each E0277, the fix is at the innermost type the first line names, or at the bound that asks for the trait
- [ ] No `as` cast was added to silence an integer mismatch: `From` where lossless, `TryFrom` where not
- [ ] Parameters take `&str`, not `&String`, and every `collect`, `parse` and `sum` has a type the compiler can see
- [ ] A trait used as `dyn` is dyn compatible, and upcasting is used only when `rust-version` is 1.86 or later
- [ ] No new trait has one implementation, no new generic parameter has one caller, and no `_` arm was added to a `match` on your own enum to quiet E0004
- [ ] Derives on generic types were checked for bounds the type does not need
