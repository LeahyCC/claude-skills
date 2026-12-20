# Probes for ownership-and-lifetimes.md

Compiled proofs for the table rows and prose claims of `skills/rust-correctness/resources/ownership-and-lifetimes.md` that have no checked sample in the skill file. Not shipped to users.

## Error lookup: rows without a pair in the skill file

Row E0506, `cannot assign to ... because it is borrowed`.

<!-- rust-expect: E0506, "because it is borrowed" -->
```rust
struct Game {
    best: u32,
}

fn reset(game: &mut Game) -> u32 {
    let best = &game.best;
    game.best = 0;
    *best
}
```

Row E0506, fix "Copy the old value out".

```rust
struct Game {
    best: u32,
}

fn reset(game: &mut Game) -> u32 {
    let best = game.best;
    game.best = 0;
    best
}
```

Row E0596, `cannot borrow ... as mutable`: a `push` through `&self`, and a local that is not declared `mut`.

<!-- rust-expect: E0596, "as mutable, as it is behind a `&` reference", "as mutable, as it is not declared as mutable" -->
```rust
struct Recorder {
    seen: Vec<u32>,
}

impl Recorder {
    fn record(&self, id: u32) {
        self.seen.push(id);
    }
}

fn greeting() -> String {
    let text = String::from("hello");
    text.push('!');
    text
}
```

Row E0596, "(E0594 `cannot assign to ...` for an assignment)": the same `&self` method with an assignment gives E0594, not E0596.

<!-- rust-expect: E0594, "cannot assign to `self.hits`, which is behind a `&` reference" -->
```rust
struct Counter {
    hits: u32,
}

impl Counter {
    fn hit(&self) {
        self.hits += 1;
    }
}
```

Row E0596, fixes "`let mut`", "`&mut self`" and "Interior mutability". The `RefCell` field keeps the `&self` signature, as the Sharing section says.

```rust
use std::cell::{Cell, RefCell};

struct Recorder {
    seen: Vec<u32>,
}

impl Recorder {
    fn record(&mut self, id: u32) {
        self.seen.push(id);
    }
}

struct SharedRecorder {
    seen: RefCell<Vec<u32>>,
    hits: Cell<u32>,
}

impl SharedRecorder {
    fn record(&self, id: u32) {
        self.seen.borrow_mut().push(id);
        self.hits.set(self.hits.get() + 1);
    }
}

fn greeting() -> String {
    let mut text = String::from("hello");
    text.push('!');
    text
}
```

Row E0716, `temporary value dropped while borrowed`.

<!-- rust-expect: E0716, "temporary value dropped while borrowed" -->
```rust
fn first_word() -> usize {
    let word = String::from(" padded ").trim();
    word.len()
}
```

Row E0716, fix "Bind it with `let` first".

```rust
fn first_word() -> usize {
    let line = String::from(" padded ");
    let word = line.trim();
    word.len()
}
```

## Error lookup: the message text in each row

The messages quoted for E0382 (both forms), E0499, E0502, E0505, E0507, E0515 (both forms), E0597 and E0373.

<!-- rust-expect: E0382, "borrow of moved value", "use of moved value", E0499, "as mutable more than once at a time", E0502, "as mutable because it is also borrowed as immutable", E0505, "because it is borrowed", E0507, "which is behind a mutable reference", E0515, "cannot return reference to local variable", "cannot return reference to temporary value", E0597, "does not live long enough", E0373, "closure may outlive the current function, but it borrows" -->
```rust
fn borrow_after_move(name: String) -> usize {
    let moved = name;
    moved.len() + name.len()
}

fn use_after_move(name: String) -> (String, String) {
    let first = name;
    let second = name;
    (first, second)
}

fn two_mutable(lists: &mut [Vec<u32>]) {
    let (head, tail) = (&mut lists[0], &mut lists[1]);
    head.append(tail);
}

fn read_and_write(values: &mut Vec<u32>) {
    for value in values.iter() {
        values.push(*value);
    }
}

fn move_while_borrowed(all: &mut Vec<String>, name: String) -> usize {
    let trimmed = name.trim();
    all.push(name);
    trimmed.len()
}

fn move_out_of_borrow(log: &mut Vec<String>) -> Vec<String> {
    *log
}

fn local(prefix: &str) -> &str {
    let text = format!("{prefix}-1");
    &text
}

fn temporary(id: u32) -> &'static str {
    &format!("item-{id}")
}

fn inner_scope() -> usize {
    let longest;
    {
        let text = String::from("inner");
        longest = text.as_str();
    }
    longest.len()
}

fn closure(words: Vec<String>) -> usize {
    let worker = std::thread::spawn(|| words.len());
    worker.join().expect("the worker should not panic")
}
```

Row E0521, "(or `of closure`)": the shape on the error index page.

<!-- rust-expect: E0521, "borrowed data escapes outside of closure" -->
```rust
fn collect_names() {
    let mut list: Vec<&str> = Vec::new();
    let _add = |el: &str| {
        list.push(el);
    };
}
```

Row E0106, `missing lifetime specifier`, and row E0521, `borrowed data escapes outside of function`: the skill file's markers check the codes, this checks the text.

<!-- rust-expect: E0521, "borrowed data escapes outside of function" -->
```rust
fn count_borrowed(words: &[String]) -> usize {
    let worker = std::thread::spawn(move || words.len());
    worker.join().expect("the worker should not panic")
}
```

<!-- rust-expect: E0106, "missing lifetime specifier" -->
```rust
fn longer(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}
```

## Claims about what compiles

Sources fragment: `let first = &v[0]; v.push(first.clone());` compiles (two-phase borrows), so it is not an E0502 sample.

```rust
fn repeat_first(values: &mut Vec<String>) {
    let first = &values[0];
    values.push(first.clone());
}
```

Row E0382, fixes "Do the move last", "Derive `Copy` for small plain data" and "`Rc` or `Arc` if two owners really exist".

```rust
use std::rc::Rc;

#[derive(Clone, Copy)]
struct Point {
    x: i32,
    y: i32,
}

fn consume(text: String) -> usize {
    text.len()
}

fn move_last(name: String) -> usize {
    let len = name.len();
    len + consume(name)
}

fn copy_twice(point: Point) -> i32 {
    let first = point;
    let second = point;
    first.x + second.y
}

fn two_owners(name: String) -> (Rc<String>, Rc<String>) {
    let shared = Rc::new(name);
    (Rc::clone(&shared), shared)
}
```

Row E0507, fixes "Borrow (`&`, `as_ref`, `as_deref`)" and `mem::replace`. Section E0499: "Two different fields of one struct never conflict".

```rust
struct Job {
    name: Option<String>,
    log: Vec<String>,
}

fn name_len(job: &mut Job) -> usize {
    job.name.as_deref().map_or(0, str::len) + job.name.as_ref().map_or(0, String::len)
}

fn swap_log(job: &mut Job, fresh: Vec<String>) -> Vec<String> {
    std::mem::replace(&mut job.log, fresh)
}

fn both_fields(job: &mut Job) {
    let (name, log) = (&mut job.name, &mut job.log);
    if let Some(taken) = name.take() {
        log.push(taken);
    }
}
```

Section E0499: `HashMap::get_disjoint_mut` (1.86) exists and returns an array of `Option<&mut V>`.

```rust
use std::collections::HashMap;

fn transfer(accounts: &mut HashMap<String, u64>, from: &str, to: &str, amount: u64) -> bool {
    let [Some(source), Some(target)] = accounts.get_disjoint_mut([from, to]) else {
        return false;
    };
    if *source < amount {
        return false;
    }
    *source -= amount;
    *target += amount;
    true
}
```

Lifetimes: elision rule 3 (a method's output borrows from `self`, whatever the other inputs are), and "`T: 'static` ... owned data passes it".

```rust
struct Names {
    all: Vec<String>,
}

impl Names {
    fn find(&self, prefix: &str) -> Option<&str> {
        self.all.iter().map(String::as_str).find(|name| name.starts_with(prefix))
    }
}

fn needs_static<T: Send + 'static>(value: T) -> std::thread::JoinHandle<T> {
    std::thread::spawn(move || value)
}

fn owned_values_pass() {
    let text = needs_static(String::from("owned"));
    let bytes = needs_static(vec![1_u8, 2]);
    let shared = needs_static(std::sync::Arc::new(String::from("shared")));
    drop((text, bytes, shared));
}
```

Lifetimes: a borrow of a local does not pass `T: 'static`.

<!-- rust-expect: E0597 -->
```rust
fn needs_static<T: Send + 'static>(value: T) -> std::thread::JoinHandle<T> {
    std::thread::spawn(move || value)
}

fn borrowed_value_fails() {
    let local = String::from("local");
    let handle = needs_static(&local);
    drop(handle);
}
```

## Signatures: the five Clippy lints

Table rows `ptr_arg`, `needless_pass_by_value`, `clone_on_copy`, `redundant_clone` and `clone_on_ref_ptr`: all five fire once the three that are off by default are switched on.

<!-- rust-expect: clippy::ptr_arg, clippy::clone_on_copy, clippy::needless_pass_by_value, clippy::redundant_clone, clippy::clone_on_ref_ptr -->
```rust
#![warn(clippy::needless_pass_by_value, clippy::redundant_clone, clippy::clone_on_ref_ptr)]
use std::sync::Arc;

fn describe(parts: &Vec<String>, sep: String, id: u32) -> String {
    let id = id.clone();
    format!("{}{sep}{id}", parts.join(&sep))
}

fn share(config: &Arc<String>) -> (Arc<String>, usize) {
    let text = config.to_string();
    (config.clone(), text.clone().len())
}
```

The "Write" column of the same rows: with the lints still on, none fires.

```rust
#![warn(clippy::needless_pass_by_value, clippy::redundant_clone, clippy::clone_on_ref_ptr)]
use std::sync::Arc;

fn describe(parts: &[String], sep: &str, id: u32) -> String {
    format!("{}{sep}{id}", parts.join(sep))
}

fn share(config: &Arc<String>) -> (Arc<String>, usize) {
    (Arc::clone(config), config.len())
}
```

Row `ptr_arg`: it also reports `&String` and `&PathBuf`, one block each so that each is proved alone.

<!-- rust-expect: clippy::ptr_arg -->
```rust
fn shout(text: &String) -> String {
    text.to_uppercase()
}
```

<!-- rust-expect: clippy::ptr_arg -->
```rust
use std::path::PathBuf;

fn is_hidden(path: &PathBuf) -> bool {
    path.starts_with(".")
}
```

Section E0502, "Clippy's `needless_range_loop` says so": an index loop over a collection that does not change.

<!-- rust-expect: clippy::needless_range_loop -->
```rust
fn total(values: &[u32]) -> u32 {
    let mut sum = 0;
    for i in 0..values.len() {
        sum += values[i];
    }
    sum
}
```

## Sharing and mutation

Every tool in the table, used once. `OnceLock` needs 1.70 and `LazyLock` needs 1.80.

```rust
use std::cell::{Cell, RefCell};
use std::rc::{Rc, Weak};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, LazyLock, Mutex, OnceLock, RwLock};
use std::thread;

static HITS: AtomicUsize = AtomicUsize::new(0);
static READY: AtomicBool = AtomicBool::new(false);
static NAME: OnceLock<String> = OnceLock::new();
static LIMIT: LazyLock<usize> = LazyLock::new(|| 64);

fn one_thread() -> u32 {
    let small = Cell::new(1_u32);
    small.set(small.get() + 1);
    let list = Rc::new(RefCell::new(vec![1_u32]));
    let observer: Weak<RefCell<Vec<u32>>> = Rc::downgrade(&list);
    Rc::clone(&list).borrow_mut().push(2);
    let borrowed_twice = list.try_borrow_mut().is_ok();
    small.get() + u32::from(borrowed_twice) + u32::from(observer.upgrade().is_some())
}

fn many_threads() -> usize {
    let state = Arc::new(Mutex::new(Vec::new()));
    let config = Arc::new(RwLock::new(String::from("config")));
    let (sender, receiver) = mpsc::channel::<usize>();
    let (bounded, _bounded_receiver) = mpsc::sync_channel::<usize>(1);
    let worker = {
        let state = Arc::clone(&state);
        let config = Arc::clone(&config);
        thread::spawn(move || {
            let len = config.read().expect("no writer should panic").len();
            state.lock().expect("no thread should panic while holding the lock").push(len);
            HITS.fetch_add(1, Ordering::Relaxed);
            READY.store(true, Ordering::Release);
            sender.send(len).is_ok() && bounded.try_send(len).is_ok()
        })
    };
    let sent = worker.join().expect("the worker should not panic");
    let name = NAME.get_or_init(|| String::from("probe"));
    receiver.recv().unwrap_or(0) + name.len() + *LIMIT + usize::from(sent)
}
```

Table costs "Not `Send`" for `Rc` and "Not `Sync`" for `RefCell`.

<!-- rust-expect: E0277, "cannot be sent between threads safely" -->
```rust
use std::rc::Rc;

fn send_rc(name: Rc<String>) {
    let worker = std::thread::spawn(move || name.len());
    drop(worker);
}
```

<!-- rust-expect: E0277, "cannot be shared between threads safely" -->
```rust
use std::cell::RefCell;

fn share_refcell(list: &RefCell<Vec<u32>>) {
    std::thread::scope(|scope| {
        scope.spawn(|| list.borrow().len());
    });
}
```

Prose "A bare `lock().unwrap()` trips the baseline (`clippy::unwrap_used`)". The guard here also lives to the end of the function, which is the lock-scope trap the PASS sample avoids.

<!-- rust-expect: clippy::unwrap_used -->
```rust
use std::sync::Mutex;

fn total(shared: &Mutex<Vec<u32>>, slow_sum: fn(&[u32]) -> u32) -> u32 {
    let items = shared.lock().unwrap();
    slow_sum(&items)
}
```

## Rows added after review

Error lookup row "`lifetime may not live long enough`". Elision gives the result the lifetime of `&self`, and the body returns `name`. The error has no code.

<!-- rust-expect: "lifetime may not live long enough" -->
```rust
struct Names {
    fallback: String,
}

impl Names {
    fn or_fallback(&self, name: &str) -> &str {
        if name.is_empty() { &self.fallback } else { name }
    }
}
```

Same row, the fix: one named lifetime on both inputs and on the output.

```rust
struct Names {
    fallback: String,
}

impl Names {
    fn or_fallback<'a>(&'a self, name: &'a str) -> &'a str {
        if name.is_empty() { &self.fallback } else { name }
    }
}
```

Same row, "do not add `'static`": the bound the wrong fix reaches for moves the error to the caller (E0597).

<!-- rust-expect: E0597 -->
```rust
struct Names {
    fallback: String,
}

impl Names {
    fn or_fallback(&self, name: &'static str) -> &str {
        if name.is_empty() { &self.fallback } else { name }
    }
}

fn caller(names: &Names) -> usize {
    let typed = String::from("ada");
    names.or_fallback(&typed).len()
}
```

Prose "Two fields of one struct do not conflict when both are borrowed through a plain path": the direct form compiles.

```rust
struct Pair {
    left: Vec<u32>,
    right: Vec<u32>,
}

fn direct(pair: &mut Pair) {
    let (left, right) = (&mut pair.left, &mut pair.right);
    left.append(right);
}
```

Same prose, "through a guard": each field access goes through `DerefMut` on the whole guard, so the two borrows overlap (E0499).

<!-- rust-expect: E0499 -->
```rust
use std::sync::Mutex;

struct Pair {
    left: Vec<u32>,
    right: Vec<u32>,
}

fn through_guard(shared: &Mutex<Pair>) {
    let mut guard = shared.lock().expect("lock poisoned");
    let (left, right) = (&mut guard.left, &mut guard.right);
    left.append(right);
}
```

Same prose, "through a method": a `&mut self` getter borrows the whole struct (E0499).

<!-- rust-expect: E0499 -->
```rust
struct Pair {
    left: Vec<u32>,
    right: Vec<u32>,
}

impl Pair {
    fn left_mut(&mut self) -> &mut Vec<u32> {
        &mut self.left
    }
}

fn through_method(pair: &mut Pair) {
    let left = pair.left_mut();
    let right = &mut pair.right;
    left.append(right);
}
```

Same prose, the fix: reborrow the guard once as `&mut Pair`, then borrow the fields from that.

```rust
use std::sync::Mutex;

struct Pair {
    left: Vec<u32>,
    right: Vec<u32>,
}

fn through_guard(shared: &Mutex<Pair>) {
    let mut guard = shared.lock().expect("lock poisoned");
    let pair = &mut *guard;
    let (left, right) = (&mut pair.left, &mut pair.right);
    left.append(right);
}
```
