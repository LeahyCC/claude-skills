# Errors and panics

When to return `Result` and when to panic, how `?` converts errors, what an error type looks like in a library and in an application, and the ways an error gets thrown away in code that compiles clean.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Result or panic
- unwrap and expect
- The question mark operator
- Library error types
- Application errors
- Swallowed errors
- Panics nobody wrote
- Checklist

## Result or panic

Return `Result` for a failure the caller can expect. Panic for a bug. The std docs say panics "are most commonly used to represent bugs that have been detected in your program" and `Result` is for "anticipated runtime failure modes". The Book adds that returning `Result` "is a good default choice when you're defining a function that might fail".

| Situation | Use |
| --- | --- |
| Failure will happen now and then: bad input, a missing file, a parse error, a rate limit | `Result` |
| The caller broke a documented contract, or an invariant your own code guarantees does not hold | Panic (`expect` with the reason, `assert!`, `unreachable!`), and say so under `# Panics` |
| A test | `unwrap` and `expect` are fine. For an example or a prototype, see the next section |

`catch_unwind` is not error handling. Its docs say it is "not recommended to use this function for a general try/catch mechanism", and it only catches unwinding panics. With `panic = "abort"` in the Cargo profile the process ends at the panic and nothing is caught. Since 1.81 an uncaught panic in an `extern "C"` function aborts the process as well. `extern "C-unwind"` (since 1.71) is the ABI that lets a panic cross.

Source: [std::error](https://doc.rust-lang.org/stable/std/error/index.html), [To panic! or Not to panic!](https://doc.rust-lang.org/stable/book/ch09-03-to-panic-or-not-to-panic.html), [std::panic::catch_unwind](https://doc.rust-lang.org/stable/std/panic/fn.catch_unwind.html), [Profiles](https://doc.rust-lang.org/stable/cargo/reference/profiles.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## unwrap and expect

Judgement, and the one wording every file in this skill uses: no `unwrap` outside tests and cases proven infallible, where the reason is written down (an `expect` message or `#[expect(clippy::unwrap_used, reason = "...")]`). The Book also allows `unwrap` in examples and prototypes. The baseline lint `clippy::unwrap_used` still fires there, because `cargo clippy --all-targets` lints `examples/` and the `clippy.toml` key below covers tests only. So in a project that uses the baseline, an example writes `expect("...")`.

Prefer `expect`: the std docs say it "is generally preferred since its `msg` field allows you to convey your intent and assumptions". They recommend that the message describe "the reason you expect" success, with the hint to "focus on the word 'should'". On its own, `clippy::unwrap_used` also fires inside `#[test]` functions. The `clippy.toml` key `allow-unwrap-in-tests = true` stops that: see [toolchain-and-lints.md](./toolchain-and-lints.md).

FAIL. This compiles, and the baseline lint `clippy::unwrap_used` reports it:

<!-- rust-expect: clippy::unwrap_used -->
```rust
fn localhost() -> std::net::IpAddr {
    "127.0.0.1".parse().unwrap()
}
```

PASS. An `expect` whose message gives the reason, or an `#[expect]` attribute with a `reason` (since 1.81, so check `rust-version` in `Cargo.toml`):

```rust
use std::net::IpAddr;

fn localhost() -> IpAddr {
    "127.0.0.1".parse().expect("hardcoded IP address should be valid")
}

#[expect(clippy::unwrap_used, reason = "the literal is a valid address")]
fn any_address() -> IpAddr {
    "0.0.0.0".parse().unwrap()
}
```

Use when: the value cannot be `None` or `Err`, and the message or reason says why.
Not when: the value comes from a user, a file, the network or the environment. Use one of these instead:

| Situation | Tool |
| --- | --- |
| Pass the failure to the caller | `?` |
| An `Option` in a function that returns `Result` | `.ok_or(err)?`, or `.ok_or_else(\|\| err)?` when building the error costs something |
| A fallback is the right answer, not a way to hide a failure | `unwrap_or(v)`, `unwrap_or_else(f)`, `unwrap_or_default()` |
| Need the value, or leave early | `let Some(x) = opt else { return ... };` (since 1.65) |
| Act only when the value is there | `if let Some(x) = opt { ... }` |
| Both cases need real handling | `match` |
| Test what is inside | `opt.is_some_and(f)` (since 1.70), `opt.is_none_or(f)` (since 1.82) |

Source: [std::error](https://doc.rust-lang.org/stable/std/error/index.html), [Option::expect](https://doc.rust-lang.org/stable/std/option/enum.Option.html#method.expect), [To panic! or Not to panic!](https://doc.rust-lang.org/stable/book/ch09-03-to-panic-or-not-to-panic.html), [Lint Configuration](https://doc.rust-lang.org/stable/clippy/lint_configuration.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## The question mark operator

On `Err(e)`, `?` returns `Err(From::from(e))`, so the function's error type must implement `From` for the error at hand. On an `Option`, `?` returns `None`. The two do not mix: turn the `Option` into a `Result` with `ok_or` first.

Every `?` error is E0277. The message says which case it is:

| Message | Cause | Fix |
| --- | --- | --- |
| `? couldn't convert the error to ConfigError` | No `From` impl for the error at hand | `impl From`, or `map_err` at the call. The pair below |
| `the ? operator can only be used in a function that returns Result or Option` (also `in a closure`, `in an async block`) | The function, closure or `async` block around the `?` returns something else, often `()` | Make it return `Result`, `main` included. In a closure or an `async` block the `?` leaves that block, not the function: end the block with `Ok(..)`, or use a `for` loop in place of the closure |
| `... can only be used on Results, not Options, in a function that returns Result` | An `Option` in a `Result` function | `.ok_or(err)?` |
| `... can only be used on Options, not Results, in a function that returns Option` | A `Result` in an `Option` function | Return `Result`. The compiler offers `.ok()?`, which throws the error away |

FAIL. No `From<ParseIntError> for ConfigError` exists, so `?` cannot convert (E0277):

<!-- rust-expect: E0277 -->
```rust
#[derive(Debug)]
struct ConfigError;

fn port(text: &str) -> Result<u16, ConfigError> {
    Ok(text.parse::<u16>()?)
}
```

PASS. An error type written by hand: `Display` for the message, `Error::source` for the cause, `From` for `?`:

```rust
use std::{error::Error, fmt, num::ParseIntError};

#[derive(Debug)]
pub struct ConfigError(ParseIntError);

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("port is not a number")
    }
}

impl Error for ConfigError {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        Some(&self.0)
    }
}

impl From<ParseIntError> for ConfigError {
    fn from(source: ParseIntError) -> Self {
        Self(source)
    }
}

fn port(text: &str) -> Result<u16, ConfigError> {
    Ok(text.parse::<u16>()?)
}
```

`main` and `#[test]` functions may return `Result<(), E>` and use `?`. When `main` returns `Err(e)`, the program prints `Error: ` and the `Debug` form of `e` to stderr, and exits with code 1. A test that returns `Err` fails.

Source: [Operator expressions](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html), [Error code E0277](https://doc.rust-lang.org/stable/error_codes/E0277.html), [std::error::Error](https://doc.rust-lang.org/stable/std/error/trait.Error.html), [std::process::Termination](https://doc.rust-lang.org/stable/std/process/trait.Termination.html), [How to Write Tests](https://doc.rust-lang.org/stable/book/ch11-01-writing-tests.html)

## Library error types

A library returns its own error type that implements `std::error::Error`, like the one above (`core::error::Error` since 1.81, for `no_std`). The API Guidelines (C-GOOD-ERR) add: the type is `Send + Sync`, never `()`, and its `Display` message is "lowercase without trailing punctuation, and typically concise".

thiserror 2 writes the same impls from attributes. From thiserror's own docs: `#[error("...")]` makes `Display`, `#[from]` makes a `From` impl and marks the source, `#[source]` (or a field named `source`) feeds `source()`, and `#[error(transparent)]` forwards both `Display` and `source()` to the inner error. They also say "Thiserror deliberately does not appear in your public API", so swapping it for hand-written impls is not a breaking change.

```rust
use std::{io, num::ParseIntError, str::Utf8Error};

#[derive(Debug, thiserror::Error)]
#[non_exhaustive]
pub enum ConfigError {
    #[error("failed to read the config file")]
    Read(#[from] io::Error),
    #[error("invalid port `{0}`")]
    Port(String, #[source] ParseIntError),
    #[error("missing key `{0}`")]
    MissingKey(String),
    #[error(transparent)]
    Encoding(#[from] Utf8Error),
}
```

`#[non_exhaustive]` on a public error enum lets a later release add a variant without breaking callers. The cost: outside the crate every `match` on it needs a wildcard arm, so callers are not told when a variant they should handle appears.

Judgement: do not put `anyhow::Error` or `Box<dyn Error>` in a library's public API, because the caller cannot match on them. anyhow's own README draws the line: "Use Anyhow if you don't care what error type your functions return, you just want it to be easy. This is common in application code. Use thiserror if you are a library that wants to design your own dedicated error type(s) so that on failures the caller gets exactly the information that you choose."

Microsoft's Pragmatic Rust Guidelines recommend a different shape (M-ERRORS-CANONICAL-STRUCTS): errors "should be a situation-specific struct that contain a `Backtrace`, a possible upstream error cause, and helper methods", with any inner kind enum kept private behind `is_xxx()` methods. That is Microsoft's advice, not an official Rust rule.

A function that cannot fail but must return a `Result` can use `Result<T, !>` since 1.100, when the never type `!` became stable. The caller then writes `let Ok(value) = f();` with no `unwrap`. `Infallible` is now a type alias for `!`, and its docs prefer `!` unless older versions must build.

Source: [Rust API Guidelines: Interoperability](https://rust-lang.github.io/api-guidelines/interoperability.html), [thiserror 2.0.21](https://docs.rs/thiserror/2.0.21/thiserror/), [Type system attributes](https://doc.rust-lang.org/stable/reference/attributes/type_system.html), [anyhow README](https://github.com/dtolnay/anyhow/blob/1.0.105/README.md), [Pragmatic Rust Guidelines: Libraries / UX Guidelines](https://microsoft.github.io/rust-guidelines/guidelines/libs/ux/index.html), [std::convert::Infallible](https://doc.rust-lang.org/stable/std/convert/type.Infallible.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## Application errors

A binary may use `anyhow::Result<T>` everywhere. This section rests on anyhow's own docs. `?` accepts any error that implements `std::error::Error`. `.context("...")` wraps an error in a message, and `.with_context(|| ...)` builds the message only on failure. `bail!(...)` returns an error at once, and `ensure!(cond, ...)` does so when `cond` is false.

```rust
use anyhow::{Context, Result, bail, ensure};

fn load_port(path: &str) -> Result<u16> {
    let text = std::fs::read_to_string(path).with_context(|| format!("failed to read {path}"))?;
    let Some(line) = text.lines().next() else {
        bail!("{path} is empty");
    };
    let port: u16 = line.trim().parse().context("port is not a number")?;
    ensure!(port >= 1024, "port {port} is reserved");
    Ok(port)
}

fn main() -> Result<()> {
    println!("listening on {}", load_port("port.txt")?);
    Ok(())
}

// With no port.txt, main exits with code 1 and prints this. The last line is the operating system's message (here from Windows):
// Error: failed to read port.txt
//
// Caused by:
//     The system cannot find the file specified. (os error 2)
```

Use when: a binary, a test, a build script. Nobody matches on the error, they read it.
Not when: a library's public API (see above), or the caller must branch on the kind of failure.

Source: [anyhow 1.0.105](https://docs.rs/anyhow/1.0.105/anyhow/), [anyhow::Error](https://docs.rs/anyhow/1.0.105/anyhow/struct.Error.html)

## Swallowed errors

FAIL. This compiles with no warning. Every statement drops an error:

```rust
use std::fs;

fn save(path: &str, data: &str) -> Result<u64, String> {
    let _ = fs::write(path, data); // discarded
    fs::remove_file("stale.tmp").ok(); // discarded
    let size = fs::metadata(path).map(|m| m.len()).unwrap_or_default(); // an error becomes 0
    if let Ok(text) = fs::read_to_string(path) {
        println!("{text}"); // no else: a failed read does nothing
    }
    match fs::read_dir(".") {
        Ok(entries) if size > 0 => println!("{} entries", entries.count()),
        Ok(_) => println!("empty file"),
        Err(_) => {} // an empty arm
    }
    fs::copy(path, "backup").map_err(|e| e.to_string())?; // the source chain is now a string
    if let Err(e) = fs::remove_file(path) {
        eprintln!("cleanup failed: {e}"); // logged, then reported as success
    }
    Ok(size)
}
```

PASS. Propagate with `?`, and handle by name the one failure that is fine:

```rust
use std::{fs, io};

fn save(path: &str, data: &str) -> io::Result<u64> {
    fs::write(path, data)?;
    match fs::remove_file("stale.tmp") {
        Ok(()) => {}
        Err(e) if e.kind() == io::ErrorKind::NotFound => {} // nothing to remove
        Err(e) => return Err(e),
    }
    Ok(fs::metadata(path)?.len())
}
```

`Result` is `#[must_use]`, so rustc's `unused_must_use` (warn by default) catches a bare `fallible();` statement. It misses every form above. The Reference calls `let _ =` the idiom for a deliberate discard. Clippy's `let_underscore_must_use` and `map_err_ignore` (both restriction, allow) report `let _ = ...` and `map_err(|_| ...)`. Judgement: a discard is fine when a comment says why the failure does not matter, and logging and carrying on is fine only when the caller could do nothing more with the error.

FAIL. This compiles. The first statement gets `unused_must_use`. The second is silent until the Clippy lint is switched on:

<!-- rust-expect: unused_must_use, clippy::let_underscore_must_use -->
```rust
#![warn(clippy::let_underscore_must_use)]

fn cleanup(path: &str) {
    std::fs::remove_file(path);
    let _ = std::fs::remove_file(path);
}
```

PASS. Return the `Result`, so the caller decides what a failed cleanup means:

```rust
#![warn(clippy::let_underscore_must_use)]

fn cleanup(path: &str) -> std::io::Result<()> {
    std::fs::remove_file(path)
}
```

Source: [Diagnostic attributes](https://doc.rust-lang.org/stable/reference/attributes/diagnostics.html), [Warn-by-default Lints](https://doc.rust-lang.org/stable/rustc/lints/listing/warn-by-default.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## Panics nobody wrote

| Code | Panics when | Checked form |
| --- | --- | --- |
| `v[i]`, `&v[a..b]` | The index is out of bounds | `v.get(i)`, `v.get(a..b)`, `first()`, iterators |
| `&s[a..b]` on a `str` | Out of bounds, or not on a `char` boundary | `s.get(a..b)`, `chars()`, `char_indices()` |
| `a + b`, `a - b`, `a * b` on integers | Overflow, in a debug build. A release build wraps by default. | `checked_add` (an `Option`), `saturating_add`, or `wrapping_add` when wrapping is meant |
| `a / b`, `a % b` on integers | `b` is zero, or a signed `MIN / -1`. In every build. | `checked_div`, `checked_rem` |
| `cell.borrow_mut()` | The `RefCell` is already borrowed | A shorter borrow, or `try_borrow_mut` |
| `unreachable!()` | It is reached | An error, unless the branch is provably dead |

Three Clippy lints find the first rows: `indexing_slicing`, `string_slice` and `arithmetic_side_effects` (all restriction, allow). Judgement: they are noisy on ordinary code, so switch them on for a module that parses untrusted input, not for a whole crate. Two more ask for the `# Errors` and `# Panics` doc sections that the API Guidelines want on public functions: `missing_errors_doc` and `missing_panics_doc` (both pedantic, allow).

FAIL. This compiles. All five lints fire once they are switched on:

<!-- rust-expect: clippy::string_slice, clippy::indexing_slicing, clippy::arithmetic_side_effects, clippy::missing_errors_doc, clippy::missing_panics_doc -->
```rust
#![warn(clippy::string_slice, clippy::indexing_slicing, clippy::arithmetic_side_effects, clippy::missing_errors_doc, clippy::missing_panics_doc)]

pub fn initial(name: &str) -> &str {
    &name[..1] // string_slice: panics on "" and on "é"
}

pub fn share(total: u32, parts: &[u32]) -> u32 {
    total / parts[0] + 1 // indexing_slicing and arithmetic_side_effects
}

pub fn port(fields: &[&str]) -> Result<u16, std::num::ParseIntError> {
    fields.first().expect("fields should not be empty").parse() // both doc lints
}
```

PASS. The same lints are on and none fires. Checked operations return `None`, and what can still fail is documented:

```rust
#![warn(clippy::string_slice, clippy::indexing_slicing, clippy::arithmetic_side_effects, clippy::missing_errors_doc, clippy::missing_panics_doc)]

pub fn initial(name: &str) -> Option<char> {
    name.chars().next()
}

pub fn share(total: u32, parts: &[u32]) -> Option<u32> {
    total.checked_div(*parts.first()?)?.checked_add(1)
}

/// Parses the first field as a port.
///
/// # Errors
///
/// Returns the parse error when the field is not a number from 0 to 65535.
///
/// # Panics
///
/// Panics if `fields` is empty.
pub fn port(fields: &[&str]) -> Result<u16, std::num::ParseIntError> {
    fields.first().expect("fields should not be empty").parse()
}
```

Source: [Behavior not considered unsafe](https://doc.rust-lang.org/stable/reference/behavior-not-considered-unsafe.html), [Operator expressions](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html), [str](https://doc.rust-lang.org/stable/std/primitive.str.html), [std::cell::RefCell](https://doc.rust-lang.org/stable/std/cell/struct.RefCell.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html), [Rust API Guidelines: Documentation](https://rust-lang.github.io/api-guidelines/documentation.html)

## Checklist

- [ ] Failures a caller can expect return `Result`. Panics are kept for bugs and are documented under `# Panics`.
- [ ] No `unwrap` outside tests and cases proven infallible, where the reason is written down. Each `expect` message says why the value should be there.
- [ ] Every `?` has a `From` impl or a `map_err` behind it, and no conversion flattens an error to a `String`
- [ ] Library errors are the crate's own type with `Display`, `Error` and `source()`, messages are lowercase with no trailing punctuation, and no public signature holds `anyhow::Error` or `Box<dyn Error>`
- [ ] No `let _ =`, `.ok()`, `unwrap_or_default()`, `if let Ok` without `else`, or empty `Err(_)` arm hides a failure that matters
- [ ] Indexing, slicing, integer arithmetic and division on outside input use the checked forms
- [ ] Nothing newer than the crate's `rust-version` is used (`#[expect]` needs 1.81, `!` as a type needs 1.100)
