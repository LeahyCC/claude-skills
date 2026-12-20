# Probes for errors-and-panics.md

Compiled proofs for the table rows and prose claims of `skills/rust-correctness/resources/errors-and-panics.md` that have no checked sample in the skill file. Not shipped to users.

## Result or panic

Table row "Panic (`expect` with the reason, `assert!`, `unreachable!`)", and the prose on `catch_unwind` and `extern "C-unwind"` (1.71): the items exist and compile. What they do at run time is in the sources fragment.

```rust
use std::panic;

/// Returns the share of `total` for one of `parts`.
///
/// # Panics
///
/// Panics if `parts` is zero.
pub fn share(total: u32, parts: u32) -> u32 {
    assert!(parts != 0, "parts should not be zero");
    total / parts
}

fn sign(value: i32) -> &'static str {
    match value.signum() {
        -1 => "negative",
        0 => "zero",
        1 => "positive",
        _ => unreachable!("signum returns only -1, 0 or 1"),
    }
}

extern "C" fn aborts_on_panic() {}

extern "C-unwind" fn may_unwind() {}

fn caught() -> bool {
    panic::catch_unwind(|| {
        aborts_on_panic();
        may_unwind();
    })
    .is_ok()
}
```

## unwrap and expect

Prose "The `clippy.toml` key `allow-unwrap-in-tests = true` stops that": the baseline `clippy.toml` sets the key, so this `unwrap` in a `#[test]` function compiles clean. That the lint fires in a test without the key is a run in the sources fragment.

```rust
#[test]
fn parses_a_port() {
    let port: u16 = "8080".parse().unwrap();
    assert_eq!(port, 8080);
}
```

Table "Replacing unwrap": every tool in the right-hand column. `let ... else` needs 1.65, `is_some_and` 1.70 and `is_none_or` 1.82.

```rust
use std::collections::HashMap;

fn question_mark(text: &str) -> Result<u16, std::num::ParseIntError> {
    let port = text.parse::<u16>()?;
    Ok(port.saturating_add(1))
}

fn ok_or(map: &HashMap<String, u16>, key: &str) -> Result<u16, String> {
    let fixed = map.get("fixed").copied().ok_or("no fixed port")?;
    let named = map.get(key).copied().ok_or_else(|| format!("no port named `{key}`"))?;
    Ok(fixed.max(named))
}

fn fallbacks(setting: Option<u16>, text: &str) -> u16 {
    let first = setting.unwrap_or(8080);
    let second = setting.unwrap_or_else(|| first.saturating_add(1));
    let third: u16 = text.parse().unwrap_or_default();
    first.max(second).max(third)
}

fn let_else(setting: Option<&str>) -> usize {
    let Some(text) = setting else {
        return 0;
    };
    text.len()
}

fn if_let(setting: Option<&str>) {
    if let Some(text) = setting {
        println!("{text}");
    }
}

fn both_cases(setting: Option<&str>) -> String {
    match setting {
        Some(text) => format!("set to {text}"),
        None => String::from("not set"),
    }
}

fn tests_inside(setting: Option<u16>, parsed: Result<u16, String>) -> bool {
    setting.is_some_and(|port| port >= 1024) && setting.is_none_or(|port| port != 8080) && parsed.is_ok_and(|port| port > 0)
}
```

## The question mark operator

Prose "On an `Option`, `?` returns `None`" and "turn the `Option` into a `Result` with `ok_or` first".

```rust
fn first_char_upper(text: &str) -> Option<char> {
    let first = text.chars().next()?;
    Some(first.to_ascii_uppercase())
}

fn first_char(text: &str) -> Result<char, String> {
    let first = text.chars().next().ok_or("text is empty")?;
    Ok(first)
}
```

Prose "The two do not mix": `?` on an `Option` in a function that returns `Result`.

<!-- rust-expect: E0277, "the `?` operator can only be used on `Result`s, not `Option`s, in a function that returns `Result`" -->
```rust
fn first_char(text: &str) -> Result<char, String> {
    let first = text.chars().next()?;
    Ok(first)
}
```

The message of the E0277 in the skill file's FAIL sample.

<!-- rust-expect: E0277, "`?` couldn't convert the error to `ConfigError`" -->
```rust
#[derive(Debug)]
struct ConfigError;

fn port(text: &str) -> Result<u16, ConfigError> {
    Ok(text.parse::<u16>()?)
}
```

Prose "`main` and `#[test]` functions may return `Result<(), E>` and use `?`".

```rust
use std::num::ParseIntError;

fn main() -> Result<(), ParseIntError> {
    let port: u16 = "8080".parse()?;
    println!("{port}");
    Ok(())
}

#[test]
fn parses() -> Result<(), ParseIntError> {
    let port: u16 = "8080".parse()?;
    assert_eq!(port, 8080);
    Ok(())
}
```

## Library error types

Prose "`core::error::Error` since 1.81": the trait can be implemented through its `core` path, and it is the same trait as `std::error::Error`.

```rust
use core::fmt;

#[derive(Debug)]
pub struct Timeout;

impl fmt::Display for Timeout {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("operation timed out")
    }
}

impl core::error::Error for Timeout {}

fn as_std(error: Timeout) -> Box<dyn std::error::Error + Send + Sync> {
    Box::new(error)
}
```

thiserror prose: "`#[source]` (or a field named `source`) feeds `source()`", "`#[from]` makes a `From` impl", and C-GOOD-ERR "the type is `Send + Sync`".

```rust
use std::error::Error as _;
use std::io;
use std::num::ParseIntError;

#[derive(Debug, thiserror::Error)]
pub enum ConfigError {
    #[error("failed to read the config file")]
    Read(#[from] io::Error),
    #[error("invalid port `{text}`")]
    Port { text: String, source: ParseIntError },
    #[error("invalid timeout `{text}`")]
    Timeout {
        text: String,
        #[source]
        cause: ParseIntError,
    },
}

fn read(path: &str) -> Result<String, ConfigError> {
    Ok(std::fs::read_to_string(path)?)
}

fn port(text: &str) -> Result<u16, ConfigError> {
    text.parse().map_err(|source| ConfigError::Port { text: text.to_owned(), source })
}

fn has_cause(error: &ConfigError) -> bool {
    error.source().is_some()
}

fn assert_send_sync<T: Send + Sync + 'static>() {}

fn check() {
    assert_send_sync::<ConfigError>();
}
```

Prose "A function that cannot fail but must return a `Result` can use `Result<T, !>` since 1.100", "the caller then writes `let Ok(value) = f();`" and "`Infallible` is now a type alias for `!`" (the last line of `caller` only compiles if they are one type).

```rust
use std::convert::Infallible;

fn tidy(text: &str) -> Result<String, !> {
    Ok(text.trim().to_owned())
}

fn caller(text: &str) -> String {
    let Ok(clean) = tidy(text);
    let same_type: Result<String, Infallible> = tidy(text);
    let Ok(again) = same_type;
    clean + &again
}
```

## Application errors

anyhow prose: the `anyhow!` macro, `{:#}` and `{:?}` formats, and `downcast_ref` are not in the skill file's sample.

```rust
use anyhow::{Context, Result, anyhow};

fn load(path: &str) -> Result<String> {
    if path.is_empty() {
        return Err(anyhow!("path is empty"));
    }
    std::fs::read_to_string(path).context("failed to read the file")
}

fn report(path: &str) -> String {
    match load(path) {
        Ok(text) => text,
        Err(error) if error.downcast_ref::<std::io::Error>().is_some() => format!("{error:#}"),
        Err(error) => format!("{error:?}"),
    }
}
```

## Swallowed errors

Prose "Clippy's `let_underscore_must_use` and `map_err_ignore` (both restriction, allow)": the skill file proves the first, this proves the second.

<!-- rust-expect: clippy::map_err_ignore -->
```rust
#![warn(clippy::map_err_ignore)]

fn port(text: &str) -> Result<u16, String> {
    text.parse().map_err(|_| String::from("invalid port"))
}
```

## Panics nobody wrote

Table column "Checked form": every method named there.

```rust
use std::cell::RefCell;

fn checked_forms(values: &[u32], text: &str, a: u32, b: u32) -> Option<u32> {
    let first = values.first()?;
    let third = values.get(2)?;
    let middle = values.get(1..3)?;
    let prefix = text.get(0..2)?;
    let boundary = text.char_indices().nth(1).map(|(index, _)| index)?;
    let initial = text.chars().next()?;
    let sum = a.checked_add(b)?;
    let quotient = a.checked_div(b)?;
    let remainder = a.checked_rem(b)?;
    let capped = a.saturating_add(b);
    let wrapped = a.wrapping_add(b);
    let cell = RefCell::new(0_u32);
    let free = cell.try_borrow_mut().is_ok();
    let length = u32::try_from(middle.len() + prefix.len() + boundary + initial.len_utf8()).ok()?;
    Some(first + third + sum + quotient + remainder + capped + wrapped + length + u32::from(free))
}
```

## Rows added after review

The question mark table: the four E0277 messages that are not about `From`. A function that returns `()`, a closure that returns `()`, an `Option` in a `Result` function, and a `Result` in an `Option` function.

<!-- rust-expect: E0277, "can only be used in a function that returns `Result` or `Option`", "can only be used in a closure that returns `Result` or `Option`", "can only be used on `Result`s, not `Option`s, in a function that returns `Result`", "can only be used on `Option`s, not `Result`s, in a function that returns `Option`" -->
```rust
use std::{fs, io};

fn report(path: &str) {
    let text = fs::read_to_string(path)?;
    println!("{text}");
}

fn sizes(paths: &[&str]) -> io::Result<usize> {
    paths.iter().for_each(|path| {
        fs::metadata(path)?;
    });
    Ok(paths.len())
}

fn first(values: &[u32]) -> Result<u32, String> {
    let value = values.first()?;
    Ok(*value)
}

fn parsed(text: &str) -> Option<u32> {
    let number = text.parse::<u32>()?;
    Some(number)
}
```

Same table, the fixes: return `Result`, loop instead of the closure, `ok_or` for the `Option`, and a `Result` return type instead of `.ok()?`.

```rust
use std::{fs, io, num::ParseIntError};

fn report(path: &str) -> io::Result<()> {
    let text = fs::read_to_string(path)?;
    println!("{text}");
    Ok(())
}

fn sizes(paths: &[&str]) -> io::Result<usize> {
    for path in paths {
        fs::metadata(path)?;
    }
    Ok(paths.len())
}

fn first(values: &[u32]) -> Result<u32, String> {
    let value = values.first().ok_or("no values")?;
    Ok(*value)
}

fn parsed(text: &str) -> Result<u32, ParseIntError> {
    let number = text.parse::<u32>()?;
    Ok(number)
}
```

Same table, "in an `async` block the `?` returns from the block": the block's value must be a `Result`.

<!-- rust-expect: E0277, "can only be used in an async block that returns `Result` or `Option`" -->
```rust
async fn load(path: &str) {
    let task = async {
        let text = tokio::fs::read_to_string(path).await?;
        println!("{text}");
    };
    task.await;
}
```

The fix: the block ends in `Ok`, and its error type is named.

```rust
async fn load(path: &str) -> std::io::Result<()> {
    let task = async {
        let text = tokio::fs::read_to_string(path).await?;
        println!("{text}");
        Ok::<(), std::io::Error>(())
    };
    task.await
}
```
