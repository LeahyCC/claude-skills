# Probes for names-and-paths.md

Compiled proofs for the table rows and prose claims of `skills/rust-correctness/resources/names-and-paths.md` that have no checked sample in the skill file. Not shipped to users.

## Error codes

Row "E0425": an unknown type in a signature is E0425 on 1.100.1, not E0412.

<!-- rust-expect: E0425 -->
```rust
fn size(index: &HashMap<String, usize>) -> usize {
    index.len()
}
```

Row "E0433": `use of undeclared type` for a type used as a path in an expression.

<!-- rust-expect: E0433 -->
```rust
fn empty() -> usize {
    HashMap::<String, usize>::new().len()
}
```

Row "E0405": a trait in a bound with no `use`.

<!-- rust-expect: E0405 -->
```rust
fn label(item: impl Display) -> String {
    item.to_string()
}
```

Row "E0599 with `items from traits can only be used if the trait is in scope`": a second trait method, `Read::read_to_string`. This is also the case where the compiler offers the similar name `read_to_end`.

<!-- rust-expect: E0599 -->
```rust
use std::fs::File;

fn slurp(mut file: File) -> std::io::Result<String> {
    let mut text = String::new();
    file.read_to_string(&mut text)?;
    Ok(text)
}
```

The fix for the block above is the `use` from the `help:` line.

```rust
use std::fs::File;
use std::io::Read;

fn slurp(mut file: File) -> std::io::Result<String> {
    let mut text = String::new();
    file.read_to_string(&mut text)?;
    Ok(text)
}
```

Row "`cannot find macro` (no code)": a `macro_rules!` macro used before its definition. The error has no code.

<!-- rust-expect: "cannot find macro `square` in this scope", unused_macros -->
```rust
fn area(side: i32) -> i32 {
    square!(side)
}

macro_rules! square {
    ($x:expr) => { $x * $x };
}
```

The same macro used after its definition compiles.

```rust
macro_rules! square {
    ($x:expr) => { $x * $x };
}

fn area(side: i32) -> i32 {
    square!(side)
}
```

Row "E0603": a private module, reached from outside. The message adds that the function is not publicly re-exported.

<!-- rust-expect: E0603 -->
```rust
mod shapes {
    mod math {
        pub fn square(x: f64) -> f64 {
            x * x
        }
    }
}

fn area(side: f64) -> f64 {
    shapes::math::square(side)
}
```

## Modules and paths

Claim "A sibling module is not in scope by its bare name", written as an import: E0432.

<!-- rust-expect: E0432 -->
```rust
mod config {
    pub const PORT: u16 = 8080;
}

mod server {
    use config::PORT;

    pub fn port() -> u16 {
        PORT
    }
}
```

Table rows `self::` and `super::super::`.

```rust
mod app {
    pub const NAME: &str = "app";

    pub mod net {
        pub const PORT: u16 = 8080;

        pub mod http {
            pub fn banner() -> String {
                format!("{} on {}", super::super::NAME, super::PORT)
            }
        }

        pub fn banner() -> String {
            self::http::banner()
        }
    }
}

fn banner() -> String {
    app::net::banner()
}
```

## std paths that are invented or outdated

Row 1: `std::sync::Lazy`, `std::sync::SyncLazy`, `std::cell::Lazy`, `std::lazy::OnceCell` and `std::sync::OnceCell` do not exist.

<!-- rust-expect: E0432 -->
```rust
use std::cell::Lazy as CellLazy;
use std::lazy::OnceCell;
use std::sync::Lazy;
use std::sync::OnceCell as SyncOnceCell;
use std::sync::SyncLazy;
```

Row 1, the replacements: `LazyLock`, `OnceLock` and `std::cell::OnceCell`.

```rust
use std::cell::OnceCell;
use std::sync::{LazyLock, OnceLock};

static LIMIT: LazyLock<u32> = LazyLock::new(|| 8);
static NAME: OnceLock<String> = OnceLock::new();

fn name() -> &'static str {
    NAME.get_or_init(|| format!("limit-{}", *LIMIT))
}

fn once() -> u32 {
    let cell: OnceCell<u32> = OnceCell::new();
    *cell.get_or_init(|| *LIMIT)
}
```

Rows 2 to 4: `Option::contains`, `Vec::drain_filter` and `HashMap::get_many_mut` are E0599.

<!-- rust-expect: E0599 -->
```rust
use std::collections::HashMap;

fn old_names(depth: Option<u32>, queue: &mut Vec<u32>, map: &mut HashMap<u32, u32>) -> bool {
    let drained: Vec<u32> = queue.drain_filter(|n| *n > 8).collect();
    let pair = map.get_many_mut([&1, &2]);
    depth.contains(&8) && drained.is_empty() && pair[0].is_some()
}
```

Rows 2 to 4, the replacements: `is_some_and`, `extract_if` and `get_disjoint_mut`.

```rust
use std::collections::HashMap;

fn new_names(depth: Option<u32>, queue: &mut Vec<u32>, map: &mut HashMap<u32, u32>) -> bool {
    let drained: Vec<u32> = queue.extract_if(.., |n| *n > 8).collect();
    let pair = map.get_disjoint_mut([&1, &2]);
    (depth == Some(8) || depth.is_some_and(|d| d > 8)) && drained.is_empty() && pair[0].is_some()
}
```

Row 5: `std::fs::try_exists` is E0425.

<!-- rust-expect: E0425 -->
```rust
fn has_config() -> bool {
    std::fs::try_exists("app.toml").unwrap_or(false)
}
```

Row 5, the replacements: `std::fs::exists` and `Path::try_exists`.

```rust
use std::path::Path;

fn has_config() -> bool {
    std::fs::exists("app.toml").unwrap_or(false) || Path::new("app.yaml").try_exists().unwrap_or(false)
}
```

Row 6: `intersperse`, `HashMap::try_insert` and `Iterator::try_collect` are E0658 on stable.

<!-- rust-expect: E0658 -->
```rust
use std::collections::HashMap;

fn unstable(values: Vec<Option<u32>>, map: &mut HashMap<u32, u32>) -> Option<Vec<u32>> {
    let spaced: Vec<u32> = [1, 2, 3].into_iter().intersperse(0).collect();
    let inserted = map.try_insert(1, spaced[0]).is_ok();
    if inserted { values.into_iter().try_collect() } else { None }
}
```

Row 6, the stable forms: collecting into `Option` or `Result`, and the `entry` API.

```rust
use std::collections::HashMap;
use std::collections::hash_map::Entry;
use std::num::ParseIntError;

fn all_present(values: Vec<Option<u32>>) -> Option<Vec<u32>> {
    values.into_iter().collect()
}

fn parse_all(inputs: &[&str]) -> Result<Vec<u32>, ParseIntError> {
    inputs.iter().map(|text| text.parse()).collect::<Result<Vec<_>, _>>()
}

fn insert_once(map: &mut HashMap<u32, u32>, key: u32, value: u32) -> bool {
    match map.entry(key) {
        Entry::Vacant(slot) => {
            slot.insert(value);
            true
        }
        Entry::Occupied(_) => false,
    }
}
```

Row 7: `assert_matches!` with no import. The error has no code.

<!-- rust-expect: "cannot find macro `assert_matches` in this scope" -->
```rust
fn check(value: Option<u32>) {
    assert_matches!(value, Some(_));
}
```

Row 7: the old nightly path is E0432.

<!-- rust-expect: E0432 -->
```rust
use std::assert_matches::assert_matches;
```

Row 7, the fix: `use std::assert_matches;`.

```rust
use std::assert_matches;

fn check(value: Option<u32>) {
    assert_matches!(value, Some(_));
}
```

## Rows added after review

Error codes row "E0061, E0308 or E0277 on the arguments of a dependency call": calls to `tokio::time` written from memory. `sleep` takes a `Duration` (E0308) and one argument (E0061). `timeout` takes the duration first, and because its second parameter is generic the swapped call is E0277, `Duration is not a future`.

<!-- rust-expect: E0308, E0061, E0277 -->
```rust
use std::time::Duration;

async fn wait() {
    tokio::time::sleep(5).await;
    tokio::time::sleep().await;
    let done = tokio::time::timeout(async {}, Duration::from_secs(1)).await;
}
```

Same row, the fix: the signatures as tokio 1.54.2 has them.

```rust
use std::time::Duration;

async fn wait() -> bool {
    tokio::time::sleep(Duration::from_secs(5)).await;
    tokio::time::timeout(Duration::from_secs(1), async {}).await.is_ok()
}
```
