# Testing

Tests are the agent's proof that a change works. This file covers where each kind of test lives and what it can see, how to run one test, and the tests that pass while proving nothing.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- Where tests live
- Doc tests
- Narrow runs
- Tests share one process
- Assertions
- unwrap in tests
- Async tests
- Tests that prove nothing
- Checklist

## Where tests live

| Kind | Where | Can see | Run only these |
| --- | --- | --- | --- |
| Unit | `#[cfg(test)] mod tests` in the file under test | Private items, through `use super::*` | `cargo test --lib` |
| Integration | `tests/*.rs`. Each file is its own crate. | The library's public API only | `cargo test --test <file>` |
| Doc | Code blocks in the doc comments of a library | The public API only | `cargo test --doc` |

```rust
fn is_valid_username(name: &str) -> bool {
    (3..=20).contains(&name.len()) && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_short_and_odd_names() {
        assert!(is_valid_username("ada_l"));
        assert!(!is_valid_username("al"));
        assert!(!is_valid_username("ada l"));
    }
}
```

- `#[cfg(test)]` code exists only in a test build. `cargo check` and `cargo clippy` skip it unless you pass `--all-targets`.
- A binary-only crate (just `src/main.rs`) has nothing an integration test can import. `use my_app::run;` in `tests/cli.rs` fails with E0432. Move the logic into `src/lib.rs` and keep `main.rs` thin.
- Shared helpers for integration tests go in `tests/common/mod.rs`. A file `tests/common.rs` would be compiled as a test crate of its own.

Source: [Test Organization](https://doc.rust-lang.org/stable/book/ch11-03-test-organization.html), [Cargo Targets](https://doc.rust-lang.org/stable/cargo/reference/cargo-targets.html)

## Doc tests

`cargo test` compiles and runs every code block in the doc comments of a library. `cargo test --all-targets` and `cargo clippy` do not (see [verification.md](./verification.md)). A binary-only crate has no doc tests: a block in `src/main.rs` never runs, and `cargo test --doc` stops with `error: no library targets found in package`. Tags go after the opening fence of the block, as in ` ```no_run `.

| Tag | Compiled | Run | Passes when |
| --- | --- | --- | --- |
| `no_run` | Yes | No | It compiles. For examples that need a network or never return. |
| `should_panic` | Yes | Yes | It panics |
| `compile_fail` | Yes | No | It fails to compile, for any reason. A typo passes too. |
| `ignore` | No | No | Never. It is reported as ignored and nothing is checked. |

In edition 2024 (Rust 1.85) rustdoc compiles the doc tests of a crate into one binary. Each still runs in its own process. There is no automatic migration, so run the doc tests after an edition change (see [edition-2024.md](./edition-2024.md)).

- Two things can break: a test that reads `std::panic::Location` (line numbers shift), and a test that reads `std::any::type_name` (the module path changes).
- Fix either with the `standalone_crate` tag, which builds that block alone as before.
- rustdoc already builds a block alone when it uses `compile_fail`, an edition tag, a global attribute such as `global_allocator`, a crate-wide attribute, or a macro that uses `$crate`.

Source: [Documentation tests](https://doc.rust-lang.org/stable/rustdoc/write-documentation/documentation-tests.html), [Rustdoc combined tests](https://doc.rust-lang.org/stable/edition-guide/rust-2024/rustdoc-doctests.html), [cargo test](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html)

## Narrow runs

```bash
cargo test -p <crate> parses_port                    # every test whose path contains "parses_port"
cargo test -p <crate> -- --exact tests::parses_port  # one test, by its full path
cargo test -p <crate> --lib                          # unit tests of the library
cargo test -p <crate> --test api                     # tests/api.rs only
cargo test -p <crate> --doc                          # doc tests only
cargo test -- --no-capture                           # let passing tests print as they run
cargo test -- --ignored                              # only #[ignore] tests
cargo test -- --include-ignored                      # everything
cargo test -- --test-threads=1                       # one test at a time
```

- Arguments before `--` go to Cargo. Arguments after it go to the test binary.
- A filter that matches nothing is not an error. `cargo test -- --exact parses_port` without the module path ran 0 tests and exited 0. Read the `running N tests` line.
- Output of a passing test is hidden unless you ask for it. `--no-capture` was spelled `--nocapture` before Rust 1.88. The old spelling still works on 1.100 and is deprecated.

Source: [cargo test](https://doc.rust-lang.org/stable/cargo/commands/cargo-test.html), [Tests](https://doc.rust-lang.org/stable/rustc/tests/index.html), [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html)

## Tests share one process

Under `cargo test`, the tests of one binary run in parallel threads of one process. Anything global is shared between them. cargo-nextest "runs each test in a separate process", so a static and the process environment are not shared there, while files and ports still are. A test that passes under nextest and fails under `cargo test` points at shared state.

| Shared thing | What goes wrong | Fix |
| --- | --- | --- |
| A fixed file path | Two tests write the same file | A directory per test, under `std::env::temp_dir()` with a unique name |
| A fixed port | The second bind fails | Bind port 0 and read `local_addr()` |
| Environment variables | One test changes what another reads | Pass the value in as an argument |
| The current directory, a `static` | Results depend on the order | Pass state in. Do not change the directory in a test. |

Judgement: `--test-threads=1` is for finding out whether a failure is a collision. It is not the fix, because the next person runs plain `cargo test`.

FAIL. `std::env::set_var` is unsafe in edition 2024, because other threads may be reading the environment (see [edition-2024.md](./edition-2024.md)). The test does not compile:

<!-- rust-expect: E0133 -->
```rust
fn data_dir() -> String {
    std::env::var("APP_DATA_DIR").unwrap_or_else(|_| "data".to_owned())
}

#[test]
fn reads_the_directory_from_the_environment() {
    std::env::set_var("APP_DATA_DIR", "/srv/app");
    assert_eq!(data_dir(), "/srv/app");
}
```

PASS. Do not wrap the call in `unsafe` to get past the error. Move the logic into a function that takes the value, and test that. `data_dir` becomes one line that reads the variable and calls it:

```rust
fn data_dir_from(value: Option<String>) -> String {
    value.unwrap_or_else(|| "data".to_owned())
}

#[test]
fn uses_the_given_directory_or_the_default() {
    assert_eq!(data_dir_from(Some("/srv/app".to_owned())), "/srv/app");
    assert_eq!(data_dir_from(None), "data");
}
```

Source: [Controlling How Tests Are Run](https://doc.rust-lang.org/stable/book/ch11-02-running-tests.html), [nextest: Why process-per-test?](https://nexte.st/docs/design/why-process-per-test/), [set_var in std::env](https://doc.rust-lang.org/stable/std/env/fn.set_var.html), [TcpListener in std::net](https://doc.rust-lang.org/stable/std/net/struct.TcpListener.html)

## Assertions

Pick the assertion by what a failure prints. These lines come from failing runs on 1.100.1:

| Assertion | A failure prints |
| --- | --- |
| `assert!(addr == expected)` | `assertion failed: addr == expected`. No values. |
| `assert_eq!(addr, expected)` | ``assertion `left == right` failed``, then `left: Some(::1)` and `right: Some(127.0.0.1)` |
| `assert!(matches!(addr, Some(IpAddr::V4(_))))` | `assertion failed: matches!(addr, Some(IpAddr::V4(_)))`. No value. |
| `assert_matches!(addr, Some(IpAddr::V4(_)))` | ``assertion `left matches right` failed``, then `left: Some(::1)` and the pattern |

FAIL. `assert_matches!` is not in the prelude, so this does not compile:

<!-- rust-expect: "cannot find macro `assert_matches` in this scope" -->
```rust
use std::net::IpAddr;

#[test]
fn parses_loopback() {
    let addr: Option<IpAddr> = "::1".parse().ok();
    assert_matches!(addr, Some(IpAddr::V6(v6)) if v6.is_loopback());
}
```

PASS. Import it from `std`. `assert_eq!` needs `PartialEq` and `Debug` on the type:

```rust
use std::assert_matches;
use std::net::{IpAddr, Ipv6Addr};

#[test]
fn parses_loopback() {
    let addr: Option<IpAddr> = "::1".parse().ok();
    assert_eq!(addr, Some(IpAddr::V6(Ipv6Addr::LOCALHOST)));
    assert_matches!(addr, Some(IpAddr::V6(v6)) if v6.is_loopback());
}
```

Use when: `rust-version` in `Cargo.toml` is 1.96 or newer, the release that made `assert_matches!` stable.
Not when: the crate supports an older Rust. Keep `assert!(matches!(..))`. Clippy's `incompatible_msrv` did not flag the macro on 1.100, so check the version yourself.

| To | Write | Watch for |
| --- | --- | --- |
| Use `?` in a test | `fn name() -> Result<(), E>`, ending in `Ok(())` | The test fails when it returns `Err`. `#[should_panic]` cannot be used on it. |
| Expect a panic | `#[should_panic(expected = "part of the message")]` | A bare `#[should_panic]` passes on any panic, also the wrong one |
| Expect an `Err` | `assert_matches!(result, Err(MyError::NotFound))`, or `assert!(result.is_err())` when any error will do | Do not use `?` on that value |

Source: [assert_matches in std](https://doc.rust-lang.org/stable/std/macro.assert_matches.html), [How to Write Tests](https://doc.rust-lang.org/stable/book/ch11-01-writing-tests.html), [Testing](https://doc.rust-lang.org/stable/reference/attributes/testing.html), [Rust Release Notes](https://doc.rust-lang.org/stable/releases.html)

## unwrap in tests

`unwrap` in a test is fine: a panic is how a test fails. The skill's baseline warns on `clippy::unwrap_used`, and `cargo clippy --all-targets` lints test code too. The `clippy.toml` key `allow-unwrap-in-tests = true` turns the lint off in test functions and `#[cfg(test)]` code. Since Clippy 0.1.100 it also covers the helpers in `tests/*.rs`, but only for a package at the workspace root. In a member crate a helper in `tests/` is still reported, so write `expect("...")` there. The key is set up in [toolchain-and-lints.md](./toolchain-and-lints.md).

Judgement: without the key, return `Result` from the test and use `?`. Do not add `#[allow]` to each test.

Source: [Lint Configuration](https://doc.rust-lang.org/stable/clippy/lint_configuration.html)

## Async tests

`#[test]` on an `async fn` is an error (`async functions cannot be used for tests`). With Tokio, use `#[tokio::test]` (third party, described in Tokio's own documentation). It needs the `macros` and `rt` features.

```rust
#[tokio::test]
async fn spawned_task_returns_its_value() {
    let handle = tokio::spawn(async { 2 + 2 });
    assert_eq!(handle.await.unwrap(), 4);
}
```

- Each test gets its own current-thread runtime by default. Code that needs worker threads uses `#[tokio::test(flavor = "multi_thread")]`, which needs the `rt-multi-thread` feature.
- `#[tokio::test(start_paused = true)]` starts with time paused. It needs the `test-util` feature. Blocking and locking rules are in [async.md](./async.md).

Source: [test in tokio](https://docs.rs/tokio/1.54.2/tokio/attr.test.html)

## Tests that prove nothing

FAIL. Four tests of one function. Each compiles, `cargo test` reports no failure, and none can catch a wrong `discounted`:

```rust
fn discounted(price_cents: u64, percent: u8) -> u64 {
    price_cents - price_cents * u64::from(percent.min(100)) / 100
}

#[test]
fn restates_the_implementation() {
    let (price, percent) = (1999, 15);
    let expected = price - price * u64::from(percent) / 100; // the same formula, so it always agrees
    assert_eq!(discounted(price, percent), expected);
}

#[test]
fn has_no_assertion() {
    let result = discounted(2000, 25); // only proves it does not panic
    println!("{result}");
}

#[test]
fn was_weakened_to_pass() {
    assert!(discounted(1999, 15) > 0); // was: assert_eq!(discounted(1999, 15), 1700)
}

#[test]
#[ignore = "fails since the rounding change"]
fn was_switched_off() {
    assert_eq!(discounted(999, 50), 500);
}
```

PASS. Expected values worked out by hand, the edges, exact comparisons, nothing ignored:

```rust
fn discounted(price_cents: u64, percent: u8) -> u64 {
    price_cents - price_cents * u64::from(percent.min(100)) / 100
}

#[test]
fn discount_known_values() {
    assert_eq!(discounted(2000, 25), 1500);
    assert_eq!(discounted(1999, 15), 1700); // 299.85 off, rounded down to 299
    assert_eq!(discounted(999, 50), 500);
    assert_eq!(discounted(1000, 0), 1000);
    assert_eq!(discounted(1000, 250), 0); // over 100 counts as 100
}
```

Microsoft's Pragmatic Rust Guidelines call the first kind a tautological test, say agents produce it often, and advise testing a property the values must satisfy instead.

FAIL. This passes too. The assertion is on the stand-in the test built, and `convert` is never called:

```rust
fn convert(cents: u64, currency: &str, rate_per_mille: impl Fn(&str) -> Option<u64>) -> Option<u64> {
    Some(cents * rate_per_mille(currency)? / 1000)
}

#[test]
fn rate_is_returned() {
    let fixed_rate = |_: &str| Some(1250);
    assert_eq!(fixed_rate("EUR"), Some(1250));
}
```

PASS. The stand-in is the input. The assertion is on the code under test:

```rust
fn convert(cents: u64, currency: &str, rate_per_mille: impl Fn(&str) -> Option<u64>) -> Option<u64> {
    Some(cents * rate_per_mille(currency)? / 1000)
}

#[test]
fn converts_with_the_given_rate() {
    assert_eq!(convert(2000, "EUR", |_| Some(1250)), Some(2500));
    assert_eq!(convert(2000, "XXX", |_| None), None);
}
```

Judgement: never delete, ignore or weaken a failing test to get a green run. This holds unless the task changes the behaviour the test pins down. Then change the expected value, and say in the report which test changed and why. The same goes for a doc test moved to `ignore` or `no_run`. A test for a bug fix must be seen failing before the fix (see [verification.md](./verification.md)).

Source: [AI, Pragmatic Rust Guidelines](https://microsoft.github.io/rust-guidelines/guidelines/ai/index.html), [Testing](https://doc.rust-lang.org/stable/reference/attributes/testing.html)

## Checklist

- [ ] Each new behaviour has a test that would fail if the behaviour broke
- [ ] Every test asserts on the output of production code, and the expected value comes from the requirement or a hand calculation
- [ ] No test was deleted, ignored or weakened to pass. Any changed expectation is named in the report.
- [ ] `assert_eq!` or `assert_matches!` where the value matters, and `assert_matches!` only when `rust-version` is 1.96 or newer
- [ ] No test depends on a fixed path, a fixed port, an environment variable or test order
- [ ] Doc tests ran, and logic that needs integration tests lives in a library crate
