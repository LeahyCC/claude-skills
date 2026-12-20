# Async

std gives `Future`, `async` and `.await`. It has no runtime. This file uses Tokio, the common runtime, and cites Tokio's own docs as that library's documentation (tokio 1.54, tokio-util 0.7). A project on another runtime follows that runtime's docs: the compiler errors here are the same, the APIs are not. The official Async Book says it is being rewritten, so nothing here rests on it. Check `rust-version` in `Cargo.toml` before using anything that names a version.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Blocking inside async
- Spawned tasks: Send and 'static
- Which mutex
- Cancellation
- Tasks and shutdown
- Async fn in traits
- Async closures and recursion
- Runtime entry points and channels
- Checklist

## Blocking inside async

Tokio swaps tasks only at `.await` points, "so code that spends a long time without reaching an `.await` will prevent other tasks from running". Nothing warns: the code compiles and the runtime stalls. On a current-thread runtime, which `#[tokio::test]` uses by default, one blocking call stops every other task.

| Blocking call | In async code |
| --- | --- |
| `std::thread::sleep` | `tokio::time::sleep(d).await` |
| `std::fs`, `std::net`, a blocking client library | `tokio::fs`, `tokio::net`, the async client, or `spawn_blocking` |
| `std::sync::mpsc` `recv`, `std::thread::JoinHandle::join` | A `tokio::sync` channel ([channels](#runtime-entry-points-and-channels)) |
| A long CPU loop (hashing, compression, parsing a large input) | `spawn_blocking`, or a pool such as rayon with a `oneshot` for the result |

None of these calls warns. CPU work moves to a blocking thread like this, and the `JoinError` reports a panic in the closure:

```rust
async fn digest(bytes: Vec<u8>) -> Result<u64, tokio::task::JoinError> {
    tokio::task::spawn_blocking(move || bytes.iter().map(|b| u64::from(*b)).sum()).await
}
```

Tokio's rules for `spawn_blocking`: it is for "bounded blocking work that eventually finishes". For work that runs as long as the program, the docs say to prefer a dedicated thread from `std::thread::spawn`. The blocking pool's thread limit is very large, so for many CPU-bound jobs the docs say to cap them with a semaphore or to use a CPU pool such as rayon. A blocking task cannot be aborted once it has started, and runtime shutdown waits for it. `tokio::spawn` does not fix CPU-bound work: a spawned task runs on the same core threads as all other async code.

Source: [tokio](https://docs.rs/tokio/1.54.2/tokio/index.html#cpu-bound-tasks-and-blocking-code), [spawn_blocking](https://docs.rs/tokio/1.54.2/tokio/task/fn.spawn_blocking.html)

## Spawned tasks: Send and 'static

`tokio::spawn` takes `F: Future + Send + 'static`. The runtime can move a task to another thread at any `.await`, and the task can outlive the function that spawned it. So it cannot hold a non-`Send` value across an `.await`, and it cannot borrow from its caller.

| Error | Cause | Fix |
| --- | --- | --- |
| E0521 `borrowed data escapes outside of function` (or `of method`) | The task uses `&self` or a reference parameter | Move an owned copy or an `Arc` clone in |
| E0373 `async block may outlive the current function, but it borrows` | The block borrows a local | `async move`, after cloning what the caller still needs |
| `error: future cannot be sent between threads safely`, with the note `future is not `Send` as this value is used across an await`. It has no error code. | An `Rc`, a `RefCell` borrow or a `std::sync::MutexGuard` is alive across an `.await` | End the value's scope with a block before the `.await`. Use `Arc` in place of `Rc`. |

FAIL. All three, in the table's order:

<!-- rust-expect: E0521, E0373, "future cannot be sent between threads safely" -->
```rust
async fn upload(name: &str) {}

fn by_ref(name: &str) {
    tokio::spawn(async move { upload(name).await });
}

fn local() {
    let name = String::from("b.csv");
    tokio::spawn(async { upload(&name).await });
}

fn guard(sent: std::sync::Arc<std::sync::Mutex<u64>>) {
    tokio::spawn(async move {
        let mut count = sent.lock().expect("lock poisoned");
        *count += 1;
        upload("c.csv").await;
    });
}
```

PASS. The task owns the name, and a block ends the guard before the `.await`:

```rust
async fn upload(name: &str) {}

fn start(name: &str, sent: std::sync::Arc<std::sync::Mutex<u64>>) {
    let name = name.to_owned();
    tokio::spawn(async move {
        {
            let mut count = sent.lock().expect("lock poisoned");
            *count += 1;
        }
        upload(&name).await;
    });
}
```

`drop(count)` before the `.await` does not fix the `Send` error on 1.100. Tokio's tutorial gives the reason: the compiler works out whether a future is `Send` from scopes only. Use a block.

Source: [tokio::spawn](https://docs.rs/tokio/1.54.2/tokio/task/fn.spawn.html), [Shared state](https://tokio.rs/tokio/tutorial/shared-state), [Spawning](https://tokio.rs/tokio/tutorial/spawning)

## Which mutex

Tokio's docs for `tokio::sync::Mutex`: "Contrary to popular belief, it is ok and often preferred to use the ordinary `Mutex` from the standard library in asynchronous code." And: "The feature that the async mutex offers over the blocking mutex is the ability to keep it locked across an `.await` point."

Use `tokio::sync::Mutex` when: the guard must stay held across an `.await`, as with a connection that two tasks must not write to at once. Lock it with `conn.lock().await`.
Not when: the value is plain data and every lock ends before the next `.await`. Use `std::sync::Mutex` there, as in the PASS above. Tokio's pattern is a struct whose non-async methods do the locking.

FAIL. Not spawned, so it compiles. It can deadlock: the task is suspended while it holds the lock, and another task on the same thread then blocks on it. Clippy reports `await_holding_lock` and `await_holding_refcell_ref` (both in `suspicious`, warn by default). The fix is the block scope shown above:

<!-- rust-expect: clippy::await_holding_lock, clippy::await_holding_refcell_ref -->
```rust
async fn notify(count: u64) {}

async fn bump(hits: &std::sync::Mutex<u64>, local: &std::cell::RefCell<u64>) {
    let mut guard = hits.lock().expect("lock poisoned");
    let mut count = local.borrow_mut();
    *guard += 1;
    *count += 1;
    notify(*guard).await;
}
```

Source: [tokio::sync::Mutex](https://docs.rs/tokio/1.54.2/tokio/sync/struct.Mutex.html), [Shared state](https://tokio.rs/tokio/tutorial/shared-state), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## Cancellation

Dropping a future cancels it. Tokio: "when an asynchronous method is cancelled, that always happens at an `.await`". The code after that `.await` never runs. Futures are dropped by `select!` (every branch that did not finish first), by `timeout` when the time is up (it returns `Err(Elapsed)`), by `JoinHandle::abort`, by dropping a `JoinSet`, and by runtime shutdown.

A future is cancel safe when dropping it and creating it again loses nothing. From Tokio's `select!` docs and the methods' own docs:

| Cancel safe | Not cancel safe |
| --- | --- |
| `mpsc::Receiver::recv`, `broadcast::Receiver::recv`, `watch::Receiver::changed`, `TcpListener::accept`, `AsyncReadExt::read`, `AsyncWriteExt::write`, `Interval::tick`, `JoinSet::join_next`, `CancellationToken::cancelled` | `read_exact`, `read_to_end`, `read_to_string`, `write_all` (data is lost). `Mutex::lock`, `RwLock::read`, `RwLock::write`, `Semaphore::acquire`, `Notify::notified` (the place in the queue is lost). `mpsc::Sender::send` (the message is dropped). |

FAIL. It compiles. Each time the sleep wins, `select!` drops a `read_exact` that may have taken bytes off the socket. The next loop starts a new one, so those bytes are gone:

```rust
use tokio::{io::AsyncReadExt, net::TcpStream, time::{Duration, sleep}};

async fn read_frame(socket: &mut TcpStream) -> std::io::Result<[u8; 1024]> {
    let mut frame = [0u8; 1024];
    loop {
        tokio::select! {
            done = socket.read_exact(&mut frame) => return done.map(|_| frame),
            () = sleep(Duration::from_secs(1)) => println!("still waiting"),
        }
    }
}
```

PASS. One future, created outside the loop and polled through `&mut`, so losing a round does not drop it:

```rust
use tokio::{io::AsyncReadExt, net::TcpStream, time::{Duration, sleep}};

async fn read_frame(socket: &mut TcpStream) -> std::io::Result<[u8; 1024]> {
    let mut frame = [0u8; 1024];
    let read = socket.read_exact(&mut frame);
    tokio::pin!(read);
    loop {
        tokio::select! {
            done = &mut read => { done?; break }
            () = sleep(Duration::from_secs(1)) => println!("still waiting"),
        }
    }
    Ok(frame)
}
```

Not when: the cancel is the end of the work. Tokio: "cancelling something that is not cancellation safe is not necessarily wrong", for example at shutdown.

Source: [select!](https://docs.rs/tokio/1.54.2/tokio/macro.select.html), [timeout](https://docs.rs/tokio/1.54.2/tokio/time/fn.timeout.html), [AsyncReadExt](https://docs.rs/tokio/1.54.2/tokio/io/trait.AsyncReadExt.html)

## Tasks and shutdown

An async call does nothing until it is awaited: "Async functions do no work when called" (the Reference). A spawned task is different. It starts at once, whether or not its handle is awaited.

FAIL. Neither call runs `flush`. rustc reports the first with `unused_must_use`, Clippy the second with `let_underscore_future`:

<!-- rust-expect: unused_must_use, clippy::let_underscore_future -->
```rust
async fn flush() {}

async fn shutdown() {
    flush();
    let _ = flush();
}
```

Two errors come from an `.await` in the wrong place:

| Error | Cause | Fix |
| --- | --- | --- |
| E0728 `await is only allowed inside async functions and blocks` | The enclosing function is not `async`. Or the `.await` is in a plain closure, as in `ids.iter().map(\|id\| fetch(*id).await)` | Make the function `async` and await it in its callers, up to `#[tokio::main]` or `#[tokio::test]`. Replace the closure with a `for` loop. Not `block_on`, which panics inside async code ([entry points](#runtime-entry-points-and-channels)) |
| E0277 `X is not a future` | `.await` on a call that is not async | Read the callee's signature. Remove the `.await`, as the `help:` says, if it really is sync |

| Want | Use | Know |
| --- | --- | --- |
| A task's result | `handle.await` | It gives `Result<T, JoinError>`. A `JoinError` means the task panicked (`is_panic`) or was cancelled (`is_cancelled`). |
| To stop a task | `handle.abort()` | The task stops at its next `.await`, and awaiting the handle gives a cancelled `JoinError` unless the task finished first. No effect on a `spawn_blocking` task that has started. |
| Fire and forget | Dropping the `JoinHandle` | The task is detached, not cancelled. It keeps running until it ends or the runtime shuts down, and no caller sees its result or its panic. |
| Many tasks | `JoinSet` | `join_next().await` gives `Option<Result<T, JoinError>>`, in the order tasks finish. Dropping the set aborts every task in it. |
| A clean shutdown | `tokio_util::sync::CancellationToken` | Clone it into each task. `cancel()` wakes every `cancelled().await`. The task cleans up and returns, and the owner awaits it. |

The worker stops taking jobs when the token is cancelled, then cleans up. `run` cancels and waits. In a real program the cancel follows a signal such as `tokio::signal::ctrl_c().await`:

```rust
use tokio::{sync::mpsc, task::JoinSet};
use tokio_util::sync::CancellationToken;

async fn worker(mut jobs: mpsc::Receiver<String>, shutdown: CancellationToken) {
    loop {
        tokio::select! {
            () = shutdown.cancelled() => break,
            Some(job) = jobs.recv() => println!("running {job}"),
        }
    }
    println!("flushed");
}

async fn run(jobs: mpsc::Receiver<String>) {
    let shutdown = CancellationToken::new();
    let mut tasks = JoinSet::new();
    tasks.spawn(worker(jobs, shutdown.clone()));
    shutdown.cancel();
    while let Some(joined) = tasks.join_next().await {
        joined.expect("worker panicked");
    }
}
```

Source: [Functions](https://doc.rust-lang.org/stable/reference/items/functions.html#async-functions), [tokio::task](https://docs.rs/tokio/1.54.2/tokio/task/index.html), [JoinHandle](https://docs.rs/tokio/1.54.2/tokio/task/struct.JoinHandle.html), [JoinSet](https://docs.rs/tokio/1.54.2/tokio/task/struct.JoinSet.html), [CancellationToken](https://docs.rs/tokio-util/0.7.20/tokio_util/sync/struct.CancellationToken.html), [Graceful Shutdown](https://tokio.rs/tokio/topics/shutdown)

## Async fn in traits

`async fn` in a trait is stable since 1.75. It does not replace the async-trait crate in every case:

| The trait is | Write | Needs |
| --- | --- | --- |
| Private or crate-internal, static dispatch | `async fn` in the trait | 1.75 |
| Public, and callers may spawn the future | `fn f(&self) -> impl Future<Output = T> + Send;`, or `#[trait_variant::make(Name: Send)]` | 1.75 |
| Used as `dyn Trait` | `#[async_trait]`, or return `Pin<Box<dyn Future<Output = T> + Send + '_>>` by hand | |
| In a crate with `rust-version` below 1.75 | `#[async_trait]` | |

FAIL. In a public trait rustc warns with `async_fn_in_trait`, because callers cannot add a `Send` bound to the returned future:

<!-- rust-expect: async_fn_in_trait -->
```rust
pub trait Store {
    async fn load(&self, key: u64) -> Option<String>;
}
```

FAIL. `warm` is the case the warning is about. A generic caller that spawns the future gets `future cannot be sent between threads safely`, and no bound on `S` fixes it. `warm_all` shows the second limit: the trait cannot be used as `dyn` on 1.100. The error is E0038, `the trait `Store` is not dyn compatible`:

<!-- rust-expect: "future cannot be sent between threads safely", E0038 -->
```rust
pub trait Store {
    async fn load(&self, key: u64) -> Option<String>;
}

pub fn warm<S: Store + Send + Sync + 'static>(store: S) {
    tokio::spawn(async move { store.load(1).await });
}

pub fn warm_all(stores: Vec<Box<dyn Store>>) {}
```

PASS. `Store` promises `Send` in the trait, and an impl can still write `async fn load`. `DynStore` boxes the future by hand, which is what `#[async_trait]` generates:

```rust
use std::pin::Pin;

pub trait Store {
    fn load(&self, key: u64) -> impl Future<Output = Option<String>> + Send;
}

pub fn warm<S: Store + Send + Sync + 'static>(store: S) {
    tokio::spawn(async move { store.load(1).await });
}

pub trait DynStore: Send + Sync {
    fn load(&self, key: u64) -> Pin<Box<dyn Future<Output = Option<String>> + Send + '_>>;
}

pub struct Memory;

impl DynStore for Memory {
    fn load(&self, key: u64) -> Pin<Box<dyn Future<Output = Option<String>> + Send + '_>> {
        Box::pin(async move { Some(key.to_string()) })
    }
}

pub async fn first_hit(stores: &[Box<dyn DynStore>]) -> Option<String> {
    stores.first()?.load(1).await
}
```

For a public trait that should serve both kinds of runtime, the announcement recommends `trait_variant::make`, from a crate published by the rust-lang org. `#[trait_variant::make(Store: Send)]` on `pub trait LocalStore` with plain `async fn` methods keeps `LocalStore` and adds a `Store` whose futures are `Send`. `Future` is in the prelude from edition 2024 ([edition-2024.md](./edition-2024.md)). Older editions need `use std::future::Future;`.

So async-trait is still needed for `dyn`, and for a `rust-version` below 1.75. It is not needed otherwise.

Source: [Announcing async fn and return-position impl Trait in traits](https://blog.rust-lang.org/2023/12/21/async-fn-rpit-in-traits/), [async-trait](https://docs.rs/async-trait/0.1.92/async_trait/), [trait_variant::make](https://docs.rs/trait-variant/latest/trait_variant/attr.make.html)

## Async closures and recursion

Async closures (`async |x| { ... }`) and the `AsyncFn`, `AsyncFnMut` and `AsyncFnOnce` traits are stable since 1.85, in every edition from 2018. Unlike `|x| async { ... }`, the future can borrow what the closure captured:

```rust
async fn twice(mut op: impl AsyncFnMut(u32)) {
    op(1).await;
    op(2).await;
}

async fn run(seen: &mut Vec<u32>) {
    twice(async |n| seen.push(n)).await;
}
```

FAIL. An `AsyncFn` bound has the same `Send` limit as an `async fn` in a trait. The type of the future it returns is an unstable associated type, so stable code cannot require it to be `Send`:

<!-- rust-expect: "future cannot be sent between threads safely" -->
```rust
fn spawn_job<F: AsyncFn() -> u32 + Send + Sync + 'static>(job: F) {
    tokio::spawn(async move { job().await });
}
```

Judgement: for a callback whose future is spawned, keep the older shape, which can name the future: `F: Fn() -> Fut + Send + 'static` with `Fut: Future<Output = u32> + Send + 'static`.

FAIL. An `async fn` that awaits itself has no finite size. The error is E0733, `recursion in an async fn requires boxing`:

<!-- rust-expect: E0733 -->
```rust
async fn depth(n: u32) -> u32 {
    if n == 0 { 0 } else { 1 + depth(n - 1).await }
}
```

Fix (since 1.77): box the recursive call, `1 + Box::pin(depth(n - 1)).await`. `Box::pin` is also what `clippy::large_futures` (`pedantic`, allow by default) suggests for a future too big for the stack.

Source: [Closure expressions](https://doc.rust-lang.org/stable/reference/expressions/closure-expr.html#async-closures), [Announcing Rust 1.85.0 and Rust 2024](https://blog.rust-lang.org/2025/02/20/Rust-1.85.0/), [AsyncFnMut](https://doc.rust-lang.org/stable/std/ops/trait.AsyncFnMut.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html), [E0733](https://doc.rust-lang.org/stable/error_codes/E0733.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## Runtime entry points and channels

- `#[tokio::main]` turns `async fn main` into a sync `main` that builds a runtime and blocks on the body. The default is the multi-thread runtime. `flavor = "current_thread"` selects one thread.
- `#[tokio::test]` gives each test its own current-thread runtime. Use `#[tokio::test(flavor = "multi_thread")]` when the test needs real parallelism.
- `block_on` inside async code panics with `Cannot start a runtime from within a runtime`. That goes for `Runtime::block_on` and `Handle::block_on`. In async code, `.await` the future. To reach async code from a sync function that async code calls, run the sync function in `spawn_blocking` and call `Handle::block_on` there.
- Both attributes need Tokio's `macros` feature, and the multi-thread runtime needs `rt-multi-thread`. See [names-and-paths.md](./names-and-paths.md) for features that hide items.

| Channel | Shape | Use for |
| --- | --- | --- |
| `mpsc::channel(n)` | Many senders, one receiver, at most `n` queued | A work queue with backpressure: `send().await` waits while it is full |
| `mpsc::unbounded_channel()` | The same with no limit, and a sync `send` | Sending from sync code. Judgement: not as a default, because nothing slows a fast producer. |
| `oneshot::channel()` | One value, once | The reply to one request, or the result of one computation |
| `watch::channel(v)` | Many receivers, only the latest value is kept | Configuration, state, a shutdown flag |
| `broadcast::channel(n)` | Many senders, many receivers, each receiver sees each value | Events to several listeners. A slow receiver gets `RecvError::Lagged`. |

`std::sync::mpsc` is not deprecated, but its `recv` blocks the thread. In async code use the Tokio channel. From sync code, its `blocking_send` and `blocking_recv` work.

Source: [tokio::main](https://docs.rs/tokio/1.54.2/tokio/attr.main.html), [tokio::test](https://docs.rs/tokio/1.54.2/tokio/attr.test.html), [Runtime](https://docs.rs/tokio/1.54.2/tokio/runtime/struct.Runtime.html#method.block_on), [tokio::sync](https://docs.rs/tokio/1.54.2/tokio/sync/index.html), [tokio::sync::mpsc](https://docs.rs/tokio/1.54.2/tokio/sync/mpsc/index.html)

## Checklist

- [ ] No `std::thread::sleep`, `std::fs`, blocking `recv` or long CPU loop runs on a runtime thread
- [ ] No `std::sync::MutexGuard`, `RefCell` borrow or `Rc` is alive across an `.await`. A block ends it, not `drop`.
- [ ] Every spawned task owns its data (`async move`, `Arc`), and its `JoinHandle` is awaited, kept in a `JoinSet`, or dropped on purpose
- [ ] Every `select!` branch in a loop is cancel safe, or its future is created outside the loop
- [ ] Every async call is awaited, spawned or returned
- [ ] A public trait with async methods promises `Send` (`impl Future + Send` or `trait_variant`). A `dyn` trait boxes its futures.
- [ ] No `block_on` is reachable from async code
- [ ] `async fn` in traits (1.75), boxed async recursion (1.77) and async closures (1.85) fit the crate's `rust-version`
