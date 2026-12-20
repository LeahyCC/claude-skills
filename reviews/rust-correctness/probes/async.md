# Probes for async.md

Compiled proofs for the claims in `skills/rust-correctness/resources/async.md` that are prose only or have no checked sample of their own in the skill file. Not shipped to users.

## Blocking inside async

"None of these calls warns": the blocking calls in the table compile with no warning inside an `async fn`.

```rust
async fn status(rx: std::sync::mpsc::Receiver<String>, worker: std::thread::JoinHandle<u64>) -> String {
    std::thread::sleep(std::time::Duration::from_secs(2));
    let saved = std::fs::read_to_string("status.txt").unwrap_or_default();
    let total: u64 = (0..50_000_000u64).map(|n| n % 7).sum();
    let joined = worker.join().unwrap_or_default();
    format!("{saved}{}{total}{joined}", rx.recv().unwrap_or_default())
}
```

Table column "In async code": the async versions exist under these paths.

```rust
async fn status(mut rx: tokio::sync::mpsc::Receiver<String>) -> String {
    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    let saved = tokio::fs::read_to_string("status.txt").await.unwrap_or_default();
    saved + &rx.recv().await.unwrap_or_default()
}
```

## Spawned tasks: Send and 'static

Table row E0521, "The task uses `&self`": the message ends `outside of method`.

<!-- rust-expect: E0521, "borrowed data escapes outside of method" -->
```rust
struct Uploader;

impl Uploader {
    async fn upload(&self) {}

    fn start(&self) {
        tokio::spawn(async move { self.upload().await });
    }
}
```

Table row E0521, "or a reference parameter": a `&str`, and the message ends `outside of function`.

<!-- rust-expect: E0521, "borrowed data escapes outside of function" -->
```rust
async fn upload(name: &str) {}

fn start(name: &str) {
    tokio::spawn(async move { upload(name).await });
}
```

Table row E0521, column "Fix": an `Arc` clone for `&self`.

```rust
use std::sync::Arc;

struct Uploader;

impl Uploader {
    async fn upload(&self) {}

    fn start(self: &Arc<Self>) {
        let this = Arc::clone(self);
        tokio::spawn(async move { this.upload().await });
    }
}
```

Table row E0373, with its message, and its fix `async move`.

<!-- rust-expect: E0373, "async block may outlive the current function, but it borrows" -->
```rust
async fn upload(name: &str) {}

fn start() {
    let name = String::from("b.csv");
    tokio::spawn(async { upload(&name).await });
}
```

```rust
async fn upload(name: &str) {}

fn start() {
    let name = String::from("b.csv");
    tokio::spawn(async move { upload(&name).await });
}
```

Table row "future cannot be sent", cause "An `Rc`": held across an `.await`.

<!-- rust-expect: "future cannot be sent between threads safely" -->
```rust
async fn notify(count: usize) {}

fn start() {
    tokio::spawn(async {
        let names = std::rc::Rc::new(vec![String::from("a")]);
        notify(names.len()).await;
        println!("{names:?}");
    });
}
```

Same row, column "Fix": "Use `Arc` in place of `Rc`".

```rust
async fn notify(count: usize) {}

fn start() {
    tokio::spawn(async {
        let names = std::sync::Arc::new(vec![String::from("a")]);
        notify(names.len()).await;
        println!("{names:?}");
    });
}
```

Same row, cause "a `RefCell` borrow": held across an `.await`.

<!-- rust-expect: "future cannot be sent between threads safely" -->
```rust
async fn notify(count: u64) {}

fn start() {
    tokio::spawn(async {
        let hits = std::cell::RefCell::new(0u64);
        let mut count = hits.borrow_mut();
        *count += 1;
        notify(*count).await;
    });
}
```

"`drop(count)` before the `.await` does not fix the `Send` error on 1.100."

<!-- rust-expect: "future cannot be sent between threads safely" -->
```rust
async fn notify(count: u64) {}

fn start(hits: std::sync::Arc<std::sync::Mutex<u64>>) {
    tokio::spawn(async move {
        let mut guard = hits.lock().expect("lock poisoned");
        *guard += 1;
        let count = *guard;
        drop(guard);
        notify(count).await;
    });
}
```

"Use a block": the same task with the guard in a block compiles.

```rust
async fn notify(count: u64) {}

fn start(hits: std::sync::Arc<std::sync::Mutex<u64>>) {
    tokio::spawn(async move {
        let count = {
            let mut guard = hits.lock().expect("lock poisoned");
            *guard += 1;
            *guard
        };
        notify(count).await;
    });
}
```

## Which mutex

An explicit `drop(guard)` before the `.await` still trips `clippy::await_holding_lock` when the function is not spawned.

<!-- rust-expect: clippy::await_holding_lock -->
```rust
async fn notify(count: u64) {}

async fn bump(hits: &std::sync::Mutex<u64>) {
    let mut guard = hits.lock().expect("lock poisoned");
    *guard += 1;
    let count = *guard;
    drop(guard);
    notify(count).await;
}
```

"The fix is the block scope shown above": the block-scope version is silent for both lints.

```rust
async fn notify(count: u64) {}

async fn bump(hits: &std::sync::Mutex<u64>, local: &std::cell::RefCell<u64>) {
    let count = {
        let mut guard = hits.lock().expect("lock poisoned");
        let mut count = local.borrow_mut();
        *guard += 1;
        *count += 1;
        *guard
    };
    notify(count).await;
}
```

`clippy::await_holding_refcell_ref`, alone.

<!-- rust-expect: clippy::await_holding_refcell_ref -->
```rust
async fn notify(count: u64) {}

async fn bump(local: &std::cell::RefCell<u64>) {
    let mut count = local.borrow_mut();
    *count += 1;
    notify(*count).await;
}
```

"Use `tokio::sync::Mutex` when: the guard must stay held across an `.await`": it compiles in a spawned task, with no lint.

```rust
use tokio::io::AsyncWriteExt;

fn send_line(conn: std::sync::Arc<tokio::sync::Mutex<tokio::net::TcpStream>>, line: String) {
    tokio::spawn(async move {
        let mut stream = conn.lock().await;
        stream.write_all(line.as_bytes()).await?;
        stream.write_all(b"\n").await
    });
}
```

## Tasks and shutdown

"A spawned task ... starts at once, whether or not its handle is awaited": an unused `JoinHandle` gives no warning.

```rust
async fn flush() {}

async fn shutdown() {
    tokio::spawn(flush());
}
```

Table rows "A task's result", "To stop a task" and the `timeout` sentence in "Cancellation": the names and types are as stated.

```rust
use tokio::task::{JoinError, JoinHandle};
use tokio::time::{Duration, error::Elapsed, timeout};

async fn outcome(handle: JoinHandle<u32>) -> String {
    handle.abort();
    let joined: Result<u32, JoinError> = handle.await;
    match joined {
        Ok(value) => format!("finished first: {value}"),
        Err(error) if error.is_cancelled() => String::from("cancelled"),
        Err(error) if error.is_panic() => String::from("panicked"),
        Err(error) => error.to_string(),
    }
}

async fn limited() -> Result<u32, Elapsed> {
    timeout(Duration::from_secs(5), async { 7 }).await
}
```

Table row "Many tasks": `join_next().await` gives `Option<Result<T, JoinError>>`.

```rust
use tokio::task::{JoinError, JoinSet};

async fn first_done(mut tasks: JoinSet<u32>) -> Option<Result<u32, JoinError>> {
    tasks.join_next().await
}
```

## Async fn in traits

"an impl can still write `async fn load`" for a trait method declared `-> impl Future + Send`.

```rust
pub trait Store {
    fn load(&self, key: u64) -> impl Future<Output = Option<String>> + Send;
}

pub struct Memory;

impl Store for Memory {
    async fn load(&self, key: u64) -> Option<String> {
        Some(key.to_string())
    }
}

pub fn warm<S: Store + Send + Sync + 'static>(store: S) {
    tokio::spawn(async move { store.load(1).await });
}
```

Table row "Private or crate-internal, static dispatch": a private trait with `async fn` gets no `async_fn_in_trait` warning, and works without spawning.

```rust
trait Store {
    async fn load(&self, key: u64) -> Option<String>;
}

struct Memory;

impl Store for Memory {
    async fn load(&self, key: u64) -> Option<String> {
        Some(key.to_string())
    }
}

async fn first<S: Store>(store: &S) -> Option<String> {
    store.load(1).await
}
```

"`Future` is in the prelude from edition 2024. Older editions need `use std::future::Future;`": E0405 on 2021 without the import, clean with it.

<!-- rust-edition: 2021 -->
<!-- rust-expect: E0405 -->
```rust
pub trait Store {
    fn load(&self, key: u64) -> impl Future<Output = Option<String>> + Send;
}
```

<!-- rust-edition: 2021 -->
```rust
use std::future::Future;

pub trait Store {
    fn load(&self, key: u64) -> impl Future<Output = Option<String>> + Send;
}
```

## Async closures and recursion

"in every edition from 2018": the async closure sample compiles on edition 2021.

<!-- rust-edition: 2021 -->
```rust
async fn twice(mut op: impl AsyncFnMut(u32)) {
    op(1).await;
    op(2).await;
}

async fn run(seen: &mut Vec<u32>) {
    twice(async |n| seen.push(n)).await;
}
```

"Unlike `|x| async { ... }`, the future can borrow what the closure captured": the older shape fails with E0373 and `captured variable cannot escape `FnMut` closure body`. With `async move` in its place it fails with E0507.

<!-- rust-expect: E0373, "captured variable cannot escape `FnMut` closure body" -->
```rust
async fn twice<F, Fut>(mut op: F)
where
    F: FnMut(u32) -> Fut,
    Fut: Future<Output = ()>,
{
    op(1).await;
    op(2).await;
}

async fn run() -> Vec<u32> {
    let mut seen = Vec::new();
    twice(|n| async { seen.push(n) }).await;
    seen
}
```

<!-- rust-expect: E0507 -->
```rust
async fn twice<F, Fut>(mut op: F)
where
    F: FnMut(u32) -> Fut,
    Fut: Future<Output = ()>,
{
    op(1).await;
    op(2).await;
}

async fn run(seen: &mut Vec<u32>) {
    twice(|n| async move { seen.push(n) }).await;
}
```

"An `AsyncFn` bound has the same `Send` limit": it cannot be spawned.

<!-- rust-expect: "future cannot be sent between threads safely" -->
```rust
fn spawn_job<F: AsyncFn() -> u32 + Send + Sync + 'static>(job: F) {
    tokio::spawn(async move { job().await });
}
```

The prose fix: "keep the older shape, which can name the future: `F: Fn() -> Fut + Send + 'static` with `Fut: Future<Output = u32> + Send + 'static`".

```rust
fn spawn_job<F, Fut>(job: F)
where
    F: Fn() -> Fut + Send + 'static,
    Fut: Future<Output = u32> + Send + 'static,
{
    tokio::spawn(async move { job().await });
}

fn start() {
    spawn_job(|| async { 7 });
}
```

The prose fix: "box the recursive call, `1 + Box::pin(depth(n - 1)).await`".

```rust
async fn depth(n: u32) -> u32 {
    if n == 0 { 0 } else { 1 + Box::pin(depth(n - 1)).await }
}
```

"`clippy::large_futures` (`pedantic`, allow by default)": it fires once switched on.

<!-- rust-expect: clippy::large_futures -->
```rust
#![warn(clippy::large_futures)]

async fn fill(_page: [u8; 32 * 1024]) {}

pub async fn run() {
    fill([0u8; 32 * 1024]).await;
}
```

"`Box::pin` is also what `clippy::large_futures` suggests": the boxed call is silent with the lint on, and the unboxed call is silent with the lint off.

```rust
#![warn(clippy::large_futures)]

async fn fill(_page: [u8; 32 * 1024]) {}

pub async fn run() {
    Box::pin(fill([0u8; 32 * 1024])).await;
}
```

```rust
async fn fill(_page: [u8; 32 * 1024]) {}

pub async fn run() {
    fill([0u8; 32 * 1024]).await;
}
```

## Runtime entry points and channels

"`flavor = "current_thread"` selects one thread": the attribute form compiles.

```rust
#[tokio::main(flavor = "current_thread")]
async fn main() {
    tokio::task::yield_now().await;
}
```

"run the sync function in `spawn_blocking` and call `Handle::block_on` there": the shape compiles. That it returns a value and does not panic is a runtime result, kept in Runs.

```rust
use tokio::runtime::Handle;

fn load_sync(handle: &Handle) -> u32 {
    handle.block_on(async { 7 })
}

async fn load() -> Result<u32, tokio::task::JoinError> {
    let handle = Handle::current();
    tokio::task::spawn_blocking(move || load_sync(&handle)).await
}
```

The channel table: each constructor, the async `send` on the bounded channel, the sync `send` on the unbounded one, `RecvError::Lagged`, and `blocking_send` and `blocking_recv` for sync code.

```rust
use tokio::sync::{broadcast, mpsc, oneshot, watch};

async fn channels() -> Option<u32> {
    let (work_tx, mut work_rx) = mpsc::channel::<u32>(8);
    work_tx.send(1).await.ok()?;

    let (log_tx, mut log_rx) = mpsc::unbounded_channel::<u32>();
    log_tx.send(2).ok()?;

    let (reply_tx, reply_rx) = oneshot::channel::<u32>();
    reply_tx.send(3).ok()?;

    let (state_tx, mut state_rx) = watch::channel(4u32);
    state_tx.send(5).ok()?;
    state_rx.changed().await.ok()?;
    let latest = *state_rx.borrow_and_update();

    let (event_tx, mut event_rx) = broadcast::channel::<u32>(16);
    event_tx.send(6).ok()?;
    let event = match event_rx.recv().await {
        Ok(event) => event,
        Err(broadcast::error::RecvError::Lagged(skipped)) => u32::try_from(skipped).ok()?,
        Err(broadcast::error::RecvError::Closed) => return None,
    };

    Some(work_rx.recv().await? + log_rx.recv().await? + reply_rx.await.ok()? + latest + event)
}

fn from_sync_code(work_tx: &mpsc::Sender<u32>, work_rx: &mut mpsc::Receiver<u32>) -> Option<u32> {
    work_tx.blocking_send(7).ok()?;
    work_rx.blocking_recv()
}
```

## Rows added after review

Tasks and shutdown, row E0728: `.await` in a function that is not `async`.

<!-- rust-expect: E0728 -->
```rust
async fn fetch(id: u32) -> u32 {
    id
}

fn total() -> u32 {
    fetch(1).await
}
```

Same row, "a closure passed to an iterator is not async either": E0728 again.

<!-- rust-expect: E0728 -->
```rust
async fn fetch(id: u32) -> u32 {
    id
}

async fn all(ids: &[u32]) -> Vec<u32> {
    ids.iter().map(|id| fetch(*id).await).collect()
}
```

Same row, the fix: an `async fn`, and a `for` loop in place of the closure.

```rust
async fn fetch(id: u32) -> u32 {
    id
}

async fn all(ids: &[u32]) -> Vec<u32> {
    let mut results = Vec::with_capacity(ids.len());
    for id in ids {
        results.push(fetch(*id).await);
    }
    results
}
```

Row E0277 `is not a future`: `.await` on a call that is not async.

<!-- rust-expect: E0277, "is not a future" -->
```rust
fn cached(id: u32) -> u32 {
    id
}

async fn total() -> u32 {
    cached(1).await
}
```
