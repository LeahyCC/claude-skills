# Ownership and lifetimes

The borrow checker said no. The compiler proves that an error exists. It does not say which fix is good, and the quickest fix (a `clone`, a `'static`, an `Arc<Mutex<_>>`) often compiles and leaves a worse design. Find the code in the table, ask its question, then take the first fix that fits.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Error lookup
- Fix by error code
- Signatures that avoid the fight
- When a clone is right
- Lifetimes
- Sharing and mutation
- Checklist

## Error lookup

Fixes are ranked best first, and the last one in a row is the last resort. Judgement: the ranking. The error index pages list most of these fixes without an order. A linked code has a FAIL and PASS pair below. `rustc --explain E0382` prints the same text as the index page for that code.

| Code and message | The compiler protects | Ask | Fixes, best first |
| --- | --- | --- | --- |
| [E0382](#e0382-use-after-move) `borrow of moved value`, `use of moved value` | A value has one owner. After a move the old name is empty. | Who should own this value? | Pass `&T` if the callee only reads. Loop over `&v`, not `v`. Do the move last. Derive `Copy` for small plain data. `Rc` or `Arc` if two owners really exist. `clone` (see [When a clone is right](#when-a-clone-is-right)). |
| [E0499](#e0499-two-mutable-borrows) `cannot borrow ... as mutable more than once at a time` | One `&mut` at a time | Can the first `&mut` end before the second starts? | End the first borrow. Entry API. Split the borrow. Indices. `RefCell`. |
| [E0502](#e0502-a-read-and-a-write-overlap) `cannot borrow ... as mutable because it is also borrowed as immutable` | Readers and a writer never overlap | Can the read finish before the write starts? | Copy the small value out. End the read first. Indices. Collect what to change, then change it. |
| [E0505](#e0505-move-while-borrowed) `cannot move out of ... because it is borrowed` | A reference must not outlive a move of its target | Does the borrow need to last past the move? | Finish with the reference, then move. Pass by reference so nothing moves. |
| E0506 `cannot assign to ... because it is borrowed` | Assigning would change what a live reference sees | Does the reader need the old value or the new one? | Copy the old value out (`let best = game.best;`, not `&game.best`). End the borrow before assigning. |
| [E0507](#e0507-move-out-of-a-borrow) `cannot move out of ... which is behind a ... reference` | A borrow does not own, so it cannot give the value away | Do I need the value, or only a look at it? | Borrow (`&`, `as_ref`, `as_deref`). `Option::take`, `mem::take`, `mem::replace`. Take `self` by value. `clone`. |
| [E0515](#e0515-a-reference-to-a-local-is-returned) `cannot return reference to local variable` (or `to temporary value`) | The local is dropped when the function returns | Who owns the data after the return? | Return the owned value. Borrow from a parameter. |
| [E0597](#e0597-does-not-live-long-enough) `... does not live long enough` | The owner is dropped while a reference is still used | Which of the two should live longer? | Declare the owner in the outer scope. Store an owned value. Look for a wrong `'static`. |
| E0716 `temporary value dropped while borrowed` | A temporary dies at the end of its statement | What should own the temporary? | Bind it with `let` first: `let line = read(); let word = line.trim();`. |
| [E0106](#e0106-missing-lifetime-specifier) `missing lifetime specifier` | Elision cannot tell what the result borrows from | Which input does the output borrow from? | Return an owned value. Add `'a` to link the output to that input. In a struct, own the data. |
| `lifetime may not live long enough` (no code, see [Lifetimes](#lifetimes)) | A returned reference lives as long as the signature promises | Which inputs can the result borrow from? | One named lifetime on each of those inputs and on the output. Return an owned value. Never `'static` on the parameter. |
| [E0373](#e0373-and-e0521-a-spawned-closure-borrows) `closure may outlive the current function, but it borrows ...` | The closure may run after the locals it borrows are gone | Should the closure own what it captures? | `move`. `std::thread::scope` if it must borrow. |
| [E0521](#e0373-and-e0521-a-spawned-closure-borrows) `borrowed data escapes outside of function` (or `of closure`) | Borrowed data is sent where it must live longer, often `'static` for a spawn | Does the task need my data, or its own? | `std::thread::scope`. Move owned data in (`to_owned`, `Arc`). |
| E0596 `cannot borrow ... as mutable` (E0594 `cannot assign to ...` for an assignment) | Mutation needs a `mut` binding or a `&mut` path | Should this be mutable, and for whom? | `let mut`. `&mut self` or `&mut T` in the signature. Interior mutability (see [Sharing and mutation](#sharing-and-mutation)). |

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), [References and Borrowing](https://doc.rust-lang.org/stable/book/ch04-02-references-and-borrowing.html)

## Fix by error code

### E0382: use after move

FAIL. `shout` takes ownership it does not need, so `name` is gone when `both` reads it again. In `show`, the `for` loop calls `into_iter()` on the `Vec`, which moves it too:

<!-- rust-expect: E0382 -->
```rust
fn shout(text: String) -> String {
    text.to_uppercase()
}

fn both(name: String) -> usize {
    shout(name).len() + name.len()
}

fn show(words: Vec<String>) -> usize {
    for word in words {
        println!("{word}");
    }
    words.len()
}
```

PASS. Borrow instead of move. The callee reads, and the caller keeps the value. `for word in &words` walks the `Vec` by reference. If the callee must keep the value, the move is right: do it last, or decide who gets a copy (see [When a clone is right](#when-a-clone-is-right)):

```rust
fn shout(text: &str) -> String {
    text.to_uppercase()
}

fn both(name: &str) -> usize {
    shout(name).len() + name.len()
}

fn show(words: Vec<String>) -> usize {
    for word in &words {
        println!("{word}");
    }
    words.len()
}
```

### E0499: two mutable borrows

FAIL. In `slot`, the `&mut` returned from the first branch keeps `map` borrowed in the rest of the function. In `merge`, the compiler does not reason about index values:

<!-- rust-expect: E0499 -->
```rust
use std::collections::HashMap;

fn slot<'a>(map: &'a mut HashMap<String, u32>, key: &str) -> &'a mut u32 {
    if let Some(found) = map.get_mut(key) {
        return found;
    }
    map.insert(key.to_owned(), 0);
    map.get_mut(key).expect("the key was inserted on the line above")
}

fn merge(lists: &mut [Vec<u32>]) {
    let (head, tail) = (&mut lists[0], &mut lists[1]);
    head.append(tail);
}
```

PASS. The entry API instead of get-then-insert: one lookup, one borrow. `split_at_mut` gives two halves that cannot overlap. `get_disjoint_mut` takes any indices and returns `Err` if they overlap or are out of bounds. It needs 1.86 (slices and `HashMap`), so check `rust-version` in `Cargo.toml` first. Two different fields of one struct do not conflict when both are borrowed through a plain path, so `(&mut s.a, &mut s.b)` needs no helper. Through a `MutexGuard` or another smart pointer, or through a `&mut self` method, each borrow takes the whole struct and it is E0499 again: reborrow once (`let s = &mut *guard;`) and take the fields from that:

```rust
use std::collections::HashMap;

fn slot<'a>(map: &'a mut HashMap<String, u32>, key: &str) -> &'a mut u32 {
    map.entry(key.to_owned()).or_default()
}

fn merge(lists: &mut [Vec<u32>]) {
    let (head, tail) = lists.split_at_mut(1);
    head[0].append(&mut tail[0]);
}

fn merge_any(lists: &mut [Vec<u32>], into: usize, from: usize) {
    if let Ok([target, source]) = lists.get_disjoint_mut([into, from]) {
        target.append(source);
    }
}
```

### E0502: a read and a write overlap

FAIL. The iterator borrows `values` for the whole loop, so `push` cannot borrow it mutably:

<!-- rust-expect: E0502 -->
```rust
fn double(values: &mut Vec<u32>) {
    for value in values.iter() {
        values.push(*value);
    }
}
```

PASS. Indices instead of references. Each `values[i]` is a borrow that ends at once:

```rust
fn double(values: &mut Vec<u32>) {
    for i in 0..values.len() {
        values.push(values[i]);
    }
}
```

Use indices when: the collection changes while you walk it, or items point at each other (graphs, trees with parent links).
Not when: the collection does not change. Iterate by reference, and Clippy's `needless_range_loop` says so.

### E0505: move while borrowed

FAIL. `trimmed` still borrows `name` when `push` moves it:

<!-- rust-expect: E0505 -->
```rust
fn store(all: &mut Vec<String>, name: String) -> usize {
    let trimmed = name.trim();
    all.push(name);
    trimmed.len()
}
```

PASS. Shorten the borrow so it ends before the move. Here that means copying the small value out first:

```rust
fn store(all: &mut Vec<String>, name: String) -> usize {
    let len = name.trim().len();
    all.push(name);
    len
}
```

### E0507: move out of a borrow

FAIL. A `&mut` cannot give its value away, because the owner would be left with a hole:

<!-- rust-expect: E0507 -->
```rust
fn take_log(log: &mut Vec<String>) -> Vec<String> {
    *log
}

fn take_name(name: &mut Option<String>) -> Option<String> {
    *name
}
```

PASS. Put something back, unless a look through `&`, `Option::as_ref` or `Option::as_deref` is enough. `mem::take` leaves the default value (an empty `Vec`), `Option::take` leaves `None`, and `mem::replace(&mut slot, value)` leaves a value you choose:

```rust
fn take_log(log: &mut Vec<String>) -> Vec<String> {
    std::mem::take(log)
}

fn take_name(name: &mut Option<String>) -> Option<String> {
    name.take()
}
```

### E0515: a reference to a local is returned

FAIL. `text` is dropped when the function returns, so the reference would dangle:

<!-- rust-expect: E0515 -->
```rust
fn label(prefix: &str, id: u32) -> &str {
    let text = format!("{prefix}-{id}");
    &text
}
```

PASS. Return the owned value:

```rust
fn label(prefix: &str, id: u32) -> String {
    format!("{prefix}-{id}")
}
```

### E0597: does not live long enough

FAIL. `'static` was added to the parameter of `keep` to quiet an earlier error. Now every caller with a local value fails:

<!-- rust-expect: E0597 -->
```rust
fn keep(text: &'static str) -> usize {
    text.len()
}

fn caller() -> usize {
    let local = String::from("not static");
    keep(&local)
}
```

PASS. Remove the `'static` and let elision work. `caller` then compiles unchanged. When no `'static` is involved, the owner sits in an inner scope and the reference is used outside it: declare the owner in the outer scope, or store an owned value:

```rust
fn keep(text: &str) -> usize {
    text.len()
}
```

### E0373 and E0521: a spawned closure borrows

FAIL. The closure borrows `words`, a local the thread may outlive:

<!-- rust-expect: E0373 -->
```rust
use std::thread;

fn count_owned(words: Vec<String>) -> usize {
    let worker = thread::spawn(|| words.len());
    worker.join().expect("the worker should not panic")
}
```

FAIL. `move` does not help when the data is itself a borrow. `spawn` needs `'static`, and `words` is not:

<!-- rust-expect: E0521 -->
```rust
use std::thread;

fn count_borrowed(words: &[String]) -> usize {
    let worker = thread::spawn(move || words.len());
    worker.join().expect("the worker should not panic")
}
```

PASS. Give the thread ownership with `move`. When it must borrow, use a scoped thread (`std::thread::scope`, since 1.63) instead of forcing `'static`: the scope joins the thread before it returns:

```rust
use std::thread;

fn count_owned(words: Vec<String>) -> usize {
    let worker = thread::spawn(move || words.len());
    worker.join().expect("the worker should not panic")
}

fn count_borrowed(words: &[String]) -> usize {
    thread::scope(|scope| {
        let worker = scope.spawn(|| words.len());
        worker.join().expect("the worker should not panic")
    })
}
```

Use scoped threads when: the work finishes before the function returns.
Not when: the thread must outlive the caller, or the spawn is an async task. Those need owned data or an `Arc`.

Source: [Rust error codes index](https://doc.rust-lang.org/stable/error_codes/error-index.html), [std::mem::take](https://doc.rust-lang.org/stable/std/mem/fn.take.html), [HashMap::entry](https://doc.rust-lang.org/stable/std/collections/struct.HashMap.html#method.entry), [slice::get_disjoint_mut](https://doc.rust-lang.org/stable/std/primitive.slice.html#method.get_disjoint_mut), [std::thread::scope](https://doc.rust-lang.org/stable/std/thread/fn.scope.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## Signatures that avoid the fight

Many borrow errors start in a signature. Take the borrowed form of what you read, and return what you made. Three of the five lints are off by default: switch them on with `#![warn(clippy::needless_pass_by_value)]` and so on when reviewing.

| Instead of | Write | Clippy lint (group, default level) |
| --- | --- | --- |
| A `&String`, `&Vec<T>` or `&PathBuf` parameter | `&str`, `&[T]`, `&Path`. They accept more callers. | `clippy::ptr_arg` (style, warn) |
| A `T` parameter that the body only reads | `&T`. The caller keeps the value and needs no clone. | `clippy::needless_pass_by_value` (pedantic, allow) |
| `.clone()` on a `Copy` type | A plain copy | `clippy::clone_on_copy` (complexity, warn) |
| A clone of a value that is never used again | Move the value | `clippy::redundant_clone` (nursery, allow). Conservative, so it misses cases. |
| `rc.clone()` on an `Rc` or `Arc` | `Rc::clone(&rc)`, which shows that only the pointer is copied | `clippy::clone_on_ref_ptr` (restriction, allow) |
| `-> &T` for data built in the function | `-> T` | None. The compiler gives E0515. |

Not when: the function stores the value or sends it to a thread. Then take it by value, so the caller decides whether to move or clone.

Source: [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## When a clone is right

The review rule is "question a clone that appeared only to silence a borrow error", not "never clone". The error index lists `clone` as one valid fix for E0382, so a clone that stays is not wrong. It is a cost someone chose. Judgement: every row of this table. No lint finds a needless clone in general, and no study measures how often agents add one, because code that compiles and passes its tests is invisible to the benchmarks.

| A clone is right when | A clone is a smell when |
| --- | --- |
| It copies a cheap handle: `Arc::clone(&a)`, `Rc::clone(&r)` | It was added right after E0382, E0502 or E0505 appeared, and nothing else changed |
| The value is small (a short `String`, a small struct) | It is inside a loop |
| It crosses a thread or task boundary that needs owned data | It copies a large collection |
| Two owners really exist and each may change its copy | Its only use is to iterate (`for x in v.clone()`). Iterate `&v`. |

Source: [Error code E0382](https://doc.rust-lang.org/stable/error_codes/E0382.html), [std::rc](https://doc.rust-lang.org/stable/std/rc/index.html)

## Lifetimes

The elision rules, in three lines. An annotation is needed only when they leave an output undecided, and in any struct, enum or type alias that holds a reference:

1. Each elided lifetime in the parameters becomes its own lifetime parameter.
2. If the parameters use exactly one lifetime, every elided output lifetime gets it.
3. In a method with a `&self` or `&mut self` receiver, every elided output lifetime gets the lifetime of `self`.

### E0106: missing lifetime specifier

FAIL. `longer` has two inputs and no receiver, so rules 2 and 3 do not apply. A struct field has no elision at all:

<!-- rust-expect: E0106 -->
```rust
fn longer(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}

struct Config {
    name: &str,
}
```

PASS. Name the lifetime the result borrows from. Let the struct own its data:

```rust
fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

struct Config {
    name: String,
}
```

Judgement: a struct owns its fields by default. Give it a lifetime parameter only when it is a short-lived view (a parser over a buffer, an iterator) that is created and dropped inside the owner's scope.

`error: lifetime may not live long enough` has no code. The body returns a reference that the signature does not promise. The usual case is a method: rule 3 ties the result to `&self`, and the body returns something borrowed from another parameter. Fix the signature with one named lifetime on every input the result may come from: `fn or_fallback<'a>(&'a self, name: &'a str) -> &'a str`. Making the parameter `&'static str` instead moves the error to every caller (E0597).

`T: 'static` is a bound on a type. It means the type holds no reference that could expire, so owned data (`String`, `Vec<u8>`, `Arc<String>`) passes it. It does not mean the value lives forever. `&'static T` is different: a reference that stays valid for the rest of the program.

Adding `'static` to make an error go away is usually wrong: the [E0597](#e0597-does-not-live-long-enough) pair shows it moving the error to every caller. When the compiler suggests `'static`, the Book says the cause is most often a dangling reference or a lifetime mismatch, and the fix is to solve that. Judgement: `Box::leak` to get a `'static` reference is the same mistake with a leak added. Edition 2024 changed when temporaries in `if let` and in tail expressions are dropped: see [edition-2024.md](./edition-2024.md).

Source: [Lifetime elision](https://doc.rust-lang.org/stable/reference/lifetime-elision.html), [Error code E0106](https://doc.rust-lang.org/stable/error_codes/E0106.html), [Validating References with Lifetimes](https://doc.rust-lang.org/stable/book/ch10-03-lifetime-syntax.html), [Static](https://doc.rust-lang.org/stable/rust-by-example/scope/lifetime/static_lifetime.html)

## Sharing and mutation

The std docs call interior mutability "something of a last resort". Try `&mut` and plain ownership first.

| Need | Tool | Cost |
| --- | --- | --- |
| Change a small value through `&`, one thread | `Cell<T>` | Values are copied or swapped in and out. Not `Sync`. |
| Change any value through `&`, one thread | `RefCell<T>` | Borrows are checked at run time. A conflicting `borrow_mut` panics. Not `Sync`. |
| Several owners | `Rc<T>` on one thread, `Arc<T>` across threads | `Rc` is not `Send`. `Arc` counts atomically, which costs more. Cycles leak unless one side is `Weak`. |
| Shared state changed across threads | `Mutex<T>`, or `RwLock<T>` for many readers and few writers | Blocks. Poisoning. Locking twice on one thread may deadlock or panic. Which `RwLock` waiter goes first depends on the operating system. |
| A counter or a flag across threads | `AtomicUsize`, `AtomicBool` | Integers, `bool` and pointers only. You pick the `Ordering`. |
| Set once, read many times | `OnceLock<T>` (since 1.70), `LazyLock<T>` (since 1.80) | One initialisation. `LazyLock` is poisoned if its closure panics. |
| Hand values from thread to thread | `std::sync::mpsc::channel`, `sync_channel` | One receiver. `send` fails once the receiver is dropped. |

Judgement: `Arc<Mutex<T>>` is right when state is truly shared and changed by several threads. Question it when one thread could own the state and the others could send it messages over a channel, or when the data is only read (`Arc<T>` alone is enough). The same goes for E0596 on a `&self` method: change it to `&mut self` first, and use a `RefCell` field only if callers must hold `&T`.

`lock()` returns `Result<MutexGuard<T>, PoisonError<..>>`. It is `Err` when another thread panicked while it held the lock. A bare `lock().unwrap()` trips the baseline (`clippy::unwrap_used`). A guard bound with `let` stays locked to the end of its scope, so drop it before slow work. A lock held across `.await` belongs to [async.md](./async.md).

PASS. `expect` states the decision to stop on a poisoned lock. The guard in `total` is a temporary, so it is dropped at the `;` and the slow work runs unlocked. This clone is a right one:

```rust
use std::sync::{Mutex, PoisonError};

fn total(shared: &Mutex<Vec<u32>>, slow_sum: fn(&[u32]) -> u32) -> u32 {
    let items = shared.lock().expect("no thread should panic while holding the lock").clone();
    slow_sum(&items)
}

fn bump(counter: &Mutex<u64>) -> u64 {
    let mut count = counter.lock().unwrap_or_else(PoisonError::into_inner);
    *count += 1;
    *count
}
```

Use `PoisonError::into_inner` when: the data cannot be left half updated, like this counter.
Not when: a panic between two writes could break an invariant. Then stop with `expect`.

Source: [std::cell](https://doc.rust-lang.org/stable/std/cell/index.html), [std::sync::Mutex](https://doc.rust-lang.org/stable/std/sync/struct.Mutex.html), [std::sync::Arc](https://doc.rust-lang.org/stable/std/sync/struct.Arc.html), [std::sync::mpsc](https://doc.rust-lang.org/stable/std/sync/mpsc/index.html), [std::sync::LazyLock](https://doc.rust-lang.org/stable/std/sync/struct.LazyLock.html)

## Checklist

- [ ] Each borrow error was fixed by answering the question for its code, not by the first edit that compiled
- [ ] Every new `clone` has a reason other than "the error went away", and none sits in a loop or copies a large collection
- [ ] No `'static` was added to a reference to quiet an error, and no `Box::leak`
- [ ] Parameters take `&str`, `&[T]` and `&Path`. Functions return owned values, not references to locals.
- [ ] Any fix that uses `get_disjoint_mut` (1.86) or `LazyLock` (1.80) was checked against `rust-version`
- [ ] `Arc<Mutex<T>>` appears only where several threads change the same state, and no guard is held across slow work
