# Probes for escape-hatches.md

Compiled proofs for the claims in `skills/rust-correctness/resources/escape-hatches.md` that are prose only or have no checked sample of their own in the skill file. Not shipped to users.

## The ranking

Rows "`let _ = result;`" and "`result.ok();`": both compile with no warning under the baseline.

```rust
use std::{fs, path::Path};

fn save(path: &Path, body: &str) {
    let _ = fs::write(path, body);
    fs::remove_file(path.with_extension("tmp")).ok();
}
```

The paragraph under the table: `clippy::let_underscore_must_use` and `clippy::unused_result_ok` report the same two lines once they are switched on.

<!-- rust-expect: clippy::let_underscore_must_use, clippy::unused_result_ok -->
```rust
#![warn(clippy::let_underscore_must_use, clippy::unused_result_ok)]
use std::{fs, path::Path};

fn save(path: &Path, body: &str) {
    let _ = fs::write(path, body);
    fs::remove_file(path.with_extension("tmp")).ok();
}
```

Row "`let _ = result;`", column "Turns off": without the `let _ =` the dropped `Result` is reported by `unused_must_use`.

<!-- rust-expect: unused_must_use -->
```rust
fn save(path: &std::path::Path, body: &str) {
    std::fs::write(path, body);
}
```

Rows "`Box::leak`", "`std::mem::forget`" and "`std::process::exit` in library code": all three compile with no warning under the baseline.

```rust
fn config_name(raw: String) -> &'static str {
    Box::leak(raw.into_boxed_str())
}

fn keep_open(file: std::fs::File) {
    std::mem::forget(file);
}

pub fn parse_port(input: &str) -> u16 {
    match input.parse() {
        Ok(port) => port,
        Err(_) => std::process::exit(2),
    }
}
```

Row "`std::process::exit` in library code", column "Reach for first": the library returns `Result` and `main` returns `ExitCode`.

```rust
use std::process::ExitCode;

pub fn parse_port(input: &str) -> Result<u16, std::num::ParseIntError> {
    input.parse()
}

fn main() -> ExitCode {
    match parse_port("8080") {
        Ok(port) => {
            println!("listening on {port}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("bad port: {error}");
            ExitCode::from(2)
        }
    }
}
```

Row "`unreachable!()`": it type-checks in a match arm and takes a message.

```rust
fn bucket(percent: u8) -> &'static str {
    match percent {
        0..=49 => "low",
        50..=100 => "high",
        _ => unreachable!("percent is validated to 0..=100 by Percent::new"),
    }
}
```

## allow and expect

"`clippy::allow_attributes` checks only outer attributes": an inner `#![allow]` that has a reason compiles with no warning, so neither baseline lint reports it.

```rust
#![allow(unused_mut, reason = "probe: an inner allow is not reported by clippy::allow_attributes")]

fn total(items: &[u32]) -> u32 {
    let mut sum = 0;
    for item in items {
        sum += item;
    }
    sum
}
```

The same inner attribute with no reason is reported by `clippy::allow_attributes_without_reason`. The clean block above is the proof that `clippy::allow_attributes` stays silent on it.

<!-- rust-expect: clippy::allow_attributes_without_reason -->
```rust
#![allow(unused_mut)]

fn total(items: &[u32]) -> u32 {
    let mut sum = 0;
    for item in items {
        sum += item;
    }
    sum
}
```

"With `#![allow(warnings)]` a crate that drops a `Result` compiles with no warning at all, under the baseline too."

```rust
#![allow(warnings)]

fn save(path: &std::path::Path, body: &str) {
    std::fs::write(path, body);
}
```

"Both take `reason`": an `#[expect]` with no reason is reported by the baseline lint `clippy::allow_attributes_without_reason`.

<!-- rust-expect: clippy::allow_attributes_without_reason -->
```rust
#[expect(non_upper_case_globals)]
const maxRetries: u32 = 3;
```

## as casts

The cast table, row by row. Each assertion is checked at compile time, so the block does not build if a row is wrong.

```rust
// Smaller integer to larger: zero-extend and sign-extend. A signed source to an unsigned target is not lossless.
const _: () = assert!(200u8 as u32 == 200 && -5i8 as i64 == -5 && -1i8 as u16 == 65535);
// Same size: a no-op on the bits.
const _: () = assert!(-1i8 as u8 == 255 && 255u8 as i8 == -1);
// Larger integer to smaller: truncates.
const _: () = assert!(1234u16 as u8 == 210 && 0xabcdu16 as u8 == 0xcd);
// Float to integer: rounds toward zero, NaN gives 0, out of range saturates.
const _: () = assert!(42.9f32 as i32 == 42 && -42.9f32 as i32 == -42);
const _: () = assert!(nan() as i32 == 0 && 1e20f32 as i32 == i32::MAX && -1e20f32 as i32 == i32::MIN);
const _: () = assert!(300.7f64 as u8 == 255 && -5.9f64 as u8 == 0 && f64::INFINITY as u8 == 255);
// Integer to float: the closest float, so not lossless past the mantissa.
const _: () = assert!(123_456_789i32 as f32 == 123_456_790.0 && 16_777_217i32 as f32 == 16_777_216.0);
// Float to float: widening is exact, narrowing rounds and overflows to infinity.
const _: () = assert!(1_234.5f32 as f64 == 1_234.5 && 1e300f64 as f32 == f32::INFINITY);
// bool, char and a unit-only enum to integer.
const _: () = assert!(true as u8 == 1 && 'A' as u32 == 65 && O_UMLAUT as u32 == 214 && O_UMLAUT as u8 == 214);
const _: () = assert!(SNOWMAN as u32 == 0x2603 && SNOWMAN as u8 == 0x03 && Level::High as u8 == 1);

const O_UMLAUT: char = 'Ö';
const SNOWMAN: char = '☃';

enum Level {
    Low,
    High,
}

const fn nan() -> f32 {
    f32::NAN
}
```

"`cast_possible_truncation` (a target too small for the source)": alone, on `u64` to `u32` and on a float to an integer.

<!-- rust-expect: clippy::cast_possible_truncation -->
```rust
#![warn(clippy::cast_possible_truncation)]

fn narrow(len: u64) -> u32 {
    len as u32
}
```

"`cast_sign_loss` (signed to unsigned)": alone.

<!-- rust-expect: clippy::cast_sign_loss -->
```rust
#![warn(clippy::cast_sign_loss)]

fn index(offset: i64) -> u64 {
    offset as u64
}
```

"`cast_possible_wrap` (unsigned to signed of the same size)": alone.

<!-- rust-expect: clippy::cast_possible_wrap -->
```rust
#![warn(clippy::cast_possible_wrap)]

fn signed(count: u32) -> i32 {
    count as i32
}
```

"`cast_lossless` (an `as` that `From` could replace)": alone.

<!-- rust-expect: clippy::cast_lossless -->
```rust
#![warn(clippy::cast_lossless)]

fn widen(small: u8) -> u64 {
    small as u64
}
```

"`as_conversions` reports every `as`": alone, on a lossless cast.

<!-- rust-expect: clippy::as_conversions -->
```rust
#![warn(clippy::as_conversions)]

fn widen(small: u8) -> u64 {
    small as u64
}
```

"All five are allow by default": the same casts with no lint switched on compile with no warning.

```rust
fn pack(len: u64, offset: i64, count: u32, small: u8) -> (u32, u64, i32, u64) {
    (len as u32, offset as u64, count as i32, small as u64)
}
```

"`usize` and `u64` have no `From` in either direction": both lines are E0277.

<!-- rust-expect: E0277 -->
```rust
fn to_u64(len: usize) -> u64 {
    u64::from(len)
}

fn to_usize(len: u64) -> usize {
    usize::from(len)
}
```

"so use `try_from`", and "`cast_signed` and `cast_unsigned` (since 1.87)": all exist on 1.100.

```rust
use std::num::TryFromIntError;

fn to_u64(len: usize) -> Result<u64, TryFromIntError> {
    u64::try_from(len)
}

fn to_usize(len: u64) -> Result<usize, TryFromIntError> {
    usize::try_from(len)
}

fn reinterpret(delta: u32, raw: i64) -> (i32, u64) {
    (delta.cast_signed(), raw.cast_unsigned())
}
```

"Use `as` when: converting a float to an integer, where no `TryFrom` exists": `u8::try_from(f64)` is E0277.

<!-- rust-expect: E0277 -->
```rust
fn level(ratio: f64) -> Option<u8> {
    u8::try_from(ratio).ok()
}
```

## What unsafe permits

"`unsafe` around a borrow error does nothing. The error stays, and `unused_unsafe` is added" (message `unnecessary `unsafe` block`).

<!-- rust-expect: E0502, "unnecessary `unsafe` block" -->
```rust
fn first_then_push(names: &mut Vec<String>) -> &String {
    let first = &names[0];
    // SAFETY: wrong. No unsafe operation is in the block.
    unsafe { names.push(String::from("z")) };
    first
}
```

"Raw pointers or `transmute` will silence it": a `transmute` that lengthens a lifetime compiles with no warning.

```rust
fn extend<'a>(name: &'a str) -> &'static str {
    // SAFETY: wrong. Nothing makes `name` live for the whole program.
    unsafe { std::mem::transmute::<&'a str, &'static str>(name) }
}
```

## The unsafe conventions

"`clippy::missing_safety_doc` (`style`, warn by default) reports a public `unsafe fn` with no `# Safety` section": alone, with the block documented.

<!-- rust-expect: clippy::missing_safety_doc -->
```rust
pub unsafe fn read_at(ptr: *const u32) -> u32 {
    // SAFETY: the caller promises `ptr` is valid.
    unsafe { ptr.read() }
}
```

The same function, private: the lint is silent, which is why the edition 2021 sample in the skill file needs no docs.

```rust
unsafe fn read_at(ptr: *const u32) -> u32 {
    // SAFETY: the caller promises `ptr` is valid.
    unsafe { ptr.read() }
}
```

"`clippy::undocumented_unsafe_blocks` reports a block with no `// SAFETY:` comment directly above": alone.

<!-- rust-expect: clippy::undocumented_unsafe_blocks -->
```rust
fn first_byte(bytes: &[u8]) -> u8 {
    assert!(!bytes.is_empty());
    unsafe { *bytes.get_unchecked(0) }
}
```

"A reference to a `static mut` is denied by the `static_mut_refs` lint."

<!-- rust-expect: static_mut_refs -->
```rust
static mut REQUESTS: u64 = 0;

fn show() {
    // SAFETY: wrong. Nothing stops another thread from writing `REQUESTS`.
    unsafe { println!("{REQUESTS}") }
}
```

## Safer tools before transmute and raw pointers

"rustc's own `unnecessary_transmutes` lint names the safe function" (message `unnecessary transmute`), for bytes and for float bits.

<!-- rust-expect: unnecessary_transmutes, "unnecessary transmute" -->
```rust
fn read_len(header: [u8; 4]) -> u32 {
    // SAFETY: every bit pattern is a valid `u32`.
    unsafe { std::mem::transmute::<[u8; 4], u32>(header) }
}

fn bits(value: f32) -> u32 {
    // SAFETY: every bit pattern is a valid `u32`.
    unsafe { std::mem::transmute::<f32, u32>(value) }
}
```

Table row "`transmute` between bytes or bits and a number": every named function exists.

```rust
fn round_trip(header: [u8; 4], value: f32) -> ([u8; 4], f32) {
    let len = u32::from_le_bytes(header) ^ u32::from_be_bytes(header) ^ u32::from_ne_bytes(header);
    (len.to_le_bytes(), f32::from_bits(value.to_bits()))
}
```

The comment "a plain `&header.len` is error E0793" in the PASS sample.

<!-- rust-expect: E0793 -->
```rust
#[repr(C, packed)]
struct Header {
    tag: u8,
    len: u32,
}

fn header_len(header: &Header) -> u32 {
    let len = &header.len;
    *len
}
```

## Rows added after review

Table "Warnings your own change caused". The checker switches `dead_code` and `unused_variables` off for every sample, so this block switches them back on. All four lints are warn by default in a real crate.

<!-- rust-expect: dead_code, unused_variables, unused_imports, unused_mut -->
```rust
#![warn(dead_code, unused_variables)]
use std::collections::HashMap;

fn old_total(prices: &[u32]) -> u32 {
    prices.iter().sum()
}

pub fn total(prices: &[u32], discount: u32) -> u32 {
    let mut sum = 0;
    sum + prices.iter().sum::<u32>()
}
```

Same table, "an underscore prefix hides it": the same dead function and unused parameter with `_` in front compile with no warning, and nothing was fixed.

```rust
#![warn(dead_code, unused_variables)]

fn _old_total(prices: &[u32]) -> u32 {
    prices.iter().sum()
}

pub fn total(prices: &[u32], _discount: u32) -> u32 {
    prices.iter().sum()
}
```

Same table, the one good use of the prefix: a parameter that a trait signature forces and this impl does not need.

```rust
#![warn(dead_code, unused_variables)]

pub trait Handler {
    fn handle(&self, event: &str) -> bool;
}

pub struct AcceptAll;

impl Handler for AcceptAll {
    fn handle(&self, _event: &str) -> bool {
        true
    }
}
```
