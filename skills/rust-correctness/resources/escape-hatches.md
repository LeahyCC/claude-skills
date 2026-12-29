# Escape hatches

`unsafe`, `as`, `#[allow]`, `todo!`, `let _ =` and the rest. Each one makes an error or a warning go away without fixing its cause. Sometimes that is the least bad option. It is never free, because the check it turns off is the one that would have caught the bug.

Sources are in [SOURCES.md](../SOURCES.md).

## Contents

- The ranking
- allow and expect
- Warnings your own change caused
- as casts
- Stubs and "for now" code
- What unsafe permits
- The unsafe conventions
- Safer tools before transmute and raw pointers
- Finding them
- Checklist

## The ranking

From least to most damage. Before using a row, try its last column. Anything with a version needs that Rust or newer: check `rust-version` in `Cargo.toml` first.

| Hatch | Turns off | Least bad when | Reach for first |
| --- | --- | --- | --- |
| `#[expect(lint, reason = "...")]` (1.81) | One lint on one item. Warns once the lint stops firing. | The lint is wrong for this code, and the reason says why | Fixing what the lint reports |
| `.expect("why")` | Handling of `None` or `Err`. Panics with your message. | The code just proved the value is there in a way the compiler cannot follow | `?`, `match`, `let ... else`. See [errors-and-panics.md](./errors-and-panics.md) |
| `.unwrap()` | The same, with no message | Tests. Elsewhere only where failure is proven impossible and `#[expect(clippy::unwrap_used, reason = "...")]` says why. The full rule is in [errors-and-panics.md](./errors-and-panics.md#unwrap-and-expect) | `.expect("why")`, then the row above |
| `as` cast | The range check on a number. Truncates, wraps or saturates in silence. | Float to integer, where no `TryFrom` exists, after a range check | `From`, `TryFrom` ([as casts](#as-casts)) |
| `let _ = result;` | The `unused_must_use` warning. The error is dropped. | Best-effort cleanup where failure changes nothing, with a comment saying so | `?`, or log the error |
| `result.ok();` | The same, and it reads like a conversion | Not as a statement | `let _ =` with a comment, or handle it |
| `#[allow(lint)]` | One lint, for as long as the attribute stays | `rust-version` is below 1.81 | `#[expect]` |
| `unreachable!()` | The compiler's proof that every case is handled, traded for a panic | An invariant rules the branch out, and the message names it | A type that cannot hold the bad state |
| `todo!()`, `unimplemented!()` | The function body. It type-checks, and panics when called. | The user asked for a stub | Writing the body |
| `#[ignore]` on a test | The test. The suite goes green without it. | The test is slow or needs a service: `#[ignore = "needs Postgres"]` | Fixing the test. See [testing.md](./testing.md) |
| `Box::leak`, a `'static` bound to end a lifetime fight | The lifetime check. The memory is never freed. | Data created once that lives for the rest of the program | Owning the value, `Arc`, `LazyLock`. See [ownership-and-lifetimes.md](./ownership-and-lifetimes.md) |
| `std::mem::forget` | The destructor. The file stays open, the lock stays held. | Handing ownership across FFI. std says `ManuallyDrop` is typically preferred. | Letting the value drop |
| `std::process::exit` in library code | Destructors on every thread's stack, and the caller's chance to handle the error | In `main` only, after cleanup | Return `Result`. `main` returns `ExitCode` (1.61). |
| `std::mem::transmute` | The type system, for one value | Almost never. std calls it "the absolute last resort". | [Safer tools](#safer-tools-before-transmute-and-raw-pointers) |
| `unsafe { }` | The compiler's check of memory safety, for a short list of operations | FFI, a primitive safe Rust cannot express, a measured hot path | Safe code |

Judgement: the order of the rows and the last two columns. What each hatch turns off comes from the pages below. `let _ = result;` and `result.ok();` compile with no warning. The lints that report them, `clippy::let_underscore_must_use` and `clippy::unused_result_ok`, are in the `restriction` group and off by default. Swallowed errors are covered in [errors-and-panics.md](./errors-and-panics.md).

Source: [mem::forget](https://doc.rust-lang.org/stable/std/mem/fn.forget.html), [process::exit](https://doc.rust-lang.org/stable/std/process/fn.exit.html), [Box::leak](https://doc.rust-lang.org/stable/std/boxed/struct.Box.html#method.leak), [mem::transmute](https://doc.rust-lang.org/stable/std/mem/fn.transmute.html), [unreachable!](https://doc.rust-lang.org/stable/std/macro.unreachable.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## allow and expect

`#[allow(lint)]` silences a lint for good. `#[expect(lint)]` (since 1.81) silences it too, and the compiler warns with `unfulfilled_lint_expectations` when the lint would no longer fire. So an `#[expect]` cannot go stale. Both take `reason = "..."`. Check `rust-version` first: below 1.81 neither `#[expect]` nor `reason` exists, so write `#[allow(lint)]` with the reason in a comment.

Use when: the lint is wrong for this one item, and you can say why in a sentence.
Not when: the lint is right and the fix is work. Then do the work.

FAIL. `#[allow]` with no reason. The baseline reports it twice, with `clippy::allow_attributes` and `clippy::allow_attributes_without_reason`:

<!-- rust-expect: clippy::allow_attributes, clippy::allow_attributes_without_reason -->
```rust
#[allow(non_upper_case_globals)]
const maxRetries: u32 = 3;
```

PASS. `#[expect]` with the reason:

```rust
#[expect(non_upper_case_globals, reason = "the name is fixed by the generated bindings")]
const maxRetries: u32 = 3;
```

FAIL. The constant was renamed and the attribute stayed. `#[expect]` says so, where `#[allow]` would say nothing:

<!-- rust-expect: unfulfilled_lint_expectations -->
```rust
#[expect(non_upper_case_globals, reason = "the name is fixed by the generated bindings")]
const MAX_RETRIES: u32 = 3;
```

The worst form is a crate-wide `#![allow(warnings)]`, `#![allow(clippy::all)]` or `#![allow(dead_code)]` added to get a clean build. With `#![allow(warnings)]` a crate that drops a `Result` compiles with no warning at all, under the baseline too. `clippy::allow_attributes` checks only outer attributes (`#[allow]`), so search for the inner form ([Finding them](#finding-them)). A lint level the whole project agrees on belongs in the `[lints]` table: see [toolchain-and-lints.md](./toolchain-and-lints.md).

Source: [Diagnostics](https://doc.rust-lang.org/stable/reference/attributes/diagnostics.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html), [Rust release notes](https://doc.rust-lang.org/stable/releases.html)

## Warnings your own change caused

A new `unused` or `dead_code` warning says your change left something behind. It fails the gate, and each quick way to quiet it is a hatch. The lints in this table are warn by default.

| Warning | It usually means | Do | Do not |
| --- | --- | --- | --- |
| `unused_imports`, `unused_mut` | An edit removed the last use | Delete the import or the `mut` | |
| `dead_code`: `function x is never used` | You wrote, or orphaned, code that nothing calls | Call it or delete it. If a later step of the task needs it, say so in the report | `#[allow(dead_code)]`, or renaming it to `_x` |
| `unused_variables` | A value is passed or computed and never read. Often the wrong variable was used | Use it, or remove it and the argument that feeds it | A `_` prefix to hide it |
| `unused_must_use` | A `Result` or a future is dropped | Handle it. See [errors-and-panics.md](./errors-and-panics.md) | `let _ =` |

Use a `_` prefix when: a signature you do not control forces the parameter (a trait method, a callback) and this body does not need it.
Not when: the value should have been used. The prefix silences the lint for good, like `#[allow]`, and nothing reports it later.

Judgement: the last two columns. A warning that was there before your change is not yours to fix. Report it (see [verification.md](./verification.md)).

Source: [Warn-by-default Lints](https://doc.rust-lang.org/stable/rustc/lints/listing/warn-by-default.html)

## as casts

`as` never panics and never fails. Between numeric types it does this:

| Cast | Result | Lossless |
| --- | --- | --- |
| Smaller integer to larger (`u8` to `u32`, `i8` to `i64`) | Zero-extends if the source is unsigned, sign-extends if signed | Yes, unless a signed source goes to an unsigned target |
| Same size (`i32` to `u32`) | No-op on the bits. `-1i8 as u8` is `255`. | No |
| Larger integer to smaller (`u32` to `u8`) | Truncates. `1234u16 as u8` is `210`. | No |
| Float to integer | Rounds toward zero. `NaN` gives `0`. Too large saturates to the type's maximum, too small to its minimum. | No |
| Integer to float | The closest float, ties to even | Not when the integer has more bits than the float's mantissa |
| Float to float | `f32` to `f64` is exact. `f64` to `f32` gives the closest `f32`, and infinity on overflow. | Only when widening |
| `bool`, `char`, unit-only enum to integer | `0` or `1`, the code point, the discriminant, then a numeric cast | Only if the target is wide enough |

FAIL. It compiles with no warning by default. The lints are switched on here to show what each reports:

<!-- rust-expect: clippy::cast_possible_truncation, clippy::cast_sign_loss, clippy::cast_possible_wrap, clippy::cast_lossless, clippy::as_conversions -->
```rust
#![warn(clippy::cast_possible_truncation, clippy::cast_sign_loss, clippy::cast_possible_wrap)]
#![warn(clippy::cast_lossless, clippy::as_conversions)]

fn pack(len: u64, offset: i64, count: u32, small: u8) -> (u32, u64, i32, u64) {
    (len as u32, offset as u64, count as i32, small as u64)
}
```

PASS. `From` where the conversion cannot fail, `TryFrom` where it can. The same lints are on and silent:

```rust
#![warn(clippy::cast_possible_truncation, clippy::cast_sign_loss, clippy::cast_possible_wrap)]
#![warn(clippy::cast_lossless, clippy::as_conversions)]
use std::num::TryFromIntError;

fn pack(len: u64, offset: i64, count: u32, small: u8) -> Result<(u32, u64, i32, u64), TryFromIntError> {
    Ok((u32::try_from(len)?, u64::try_from(offset)?, i32::try_from(count)?, u64::from(small)))
}
```

`cast_possible_truncation` (a target too small for the source), `cast_sign_loss` (signed to unsigned), `cast_possible_wrap` (unsigned to signed of the same size) and `cast_lossless` (an `as` that `From` could replace) are in Clippy's `pedantic` group. `as_conversions` reports every `as` and is in `restriction`. All five are allow by default.

Use `as` when: converting a float to an integer, where no `TryFrom` exists. Judgement: check `is_finite` and the range first, and say in a comment that the saturation is meant.
Not when: `From` or `TryFrom` exists for the pair. `usize` and `u64` have no `From` in either direction, so use `try_from`. To change only the sign on purpose, `cast_signed` and `cast_unsigned` (since 1.87) say so in the name.

Source: [Operator expressions](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html#type-cast-expressions), [TryFrom](https://doc.rust-lang.org/stable/std/convert/trait.TryFrom.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## Stubs and "for now" code

`todo!()` and `unimplemented!()` type-check as any return type and panic when reached. The build is green and the work is not done.

FAIL. This compiles. Only the baseline lints `clippy::todo` and `clippy::unimplemented` report it:

<!-- rust-expect: clippy::todo, clippy::unimplemented -->
```rust
fn fee_cents(total_cents: u64, express: bool) -> u64 {
    if express { todo!("express fee") } else { unimplemented!() }
}
```

The baseline finds none of the other shapes: a body that returns `Ok(())`, `Default::default()` or a fixed value under a "for now" comment, a `// TODO` with no code, an error arm that only logs, a test marked `#[ignore]`. Judgement: a task is not finished while a `todo!`, an `unimplemented!` or a placeholder body remains in the diff, unless the user asked for a stub. When they did, write `todo!("what is missing")` and list each stub in the report. The stub sweep is in [verification.md](./verification.md).

Source: [todo!](https://doc.rust-lang.org/stable/std/macro.todo.html), [unimplemented!](https://doc.rust-lang.org/stable/std/macro.unimplemented.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html)

## What unsafe permits

The Book lists five things `unsafe` allows: dereference a raw pointer, call an unsafe function or method, access or modify a mutable static variable, implement an unsafe trait, access fields of a union. The Reference's list also has declaring an `extern` block, applying an unsafe attribute, and calling a `#[target_feature]` function from a function without that feature. Nothing else changes. The Book: "`unsafe` doesn't turn off the borrow checker or disable any of Rust's other safety checks".

FAIL. `unsafe` around a borrow error does nothing. The error stays, and `unused_unsafe` is added:

<!-- rust-expect: E0502, unused_unsafe -->
```rust
fn first_then_push(names: &mut Vec<String>) -> &String {
    let first = &names[0];
    // SAFETY: wrong. No unsafe operation is in the block.
    unsafe { names.push(String::from("z")) };
    first
}
```

Use when: calling foreign code, building a primitive that safe Rust cannot express, or a hot path where a benchmark shows the safe version is too slow. Judgement: this list and the next line are advice, not an official rule.
Not when: the goal is to get past a borrow, lifetime, `Send` or type error. Raw pointers or `transmute` will silence it, the error was correct, and the result is undefined behaviour. Fix the ownership: see [ownership-and-lifetimes.md](./ownership-and-lifetimes.md).

One C-to-Rust benchmark (CRUST-Bench) found `unsafe` rare in model output when the prompt said to avoid it. It tested earlier models, and it counted `unsafe`, not whether each use was justified.

The Reference: "`unsafe` only means that avoiding undefined behavior is on the programmer". Its page [Behavior considered undefined](https://doc.rust-lang.org/stable/reference/behavior-considered-undefined.html) has the list, and says the list is not exhaustive. The entries agent-written code hits:

- Data races.
- Reading or writing through a dangling or misaligned pointer.
- Producing an invalid value: a `bool` that is not 0 or 1, an integer, float or pointer read from uninitialised memory, a null or dangling reference, an enum with a bad discriminant.
- Breaking the aliasing rules: a `&mut T` while another pointer to the same data is used, or a write to data behind a `&T` outside an `UnsafeCell`.

Source: [Unsafe Rust](https://doc.rust-lang.org/stable/book/ch20-01-unsafe-rust.html), [Unsafety](https://doc.rust-lang.org/stable/reference/unsafety.html), [Behavior considered undefined](https://doc.rust-lang.org/stable/reference/behavior-considered-undefined.html), [CRUST-Bench](https://arxiv.org/html/2504.15254v3)

## The unsafe conventions

Every `unsafe` block gets a `// SAFETY:` comment on the lines above it, saying why this use is sound. Every `unsafe fn` gets a `# Safety` section in its docs, saying what the caller must uphold. The std docs for the `unsafe` keyword use both, and the Book calls the `SAFETY` comment idiomatic. Three lints check this:

| Lint | Group, default | Reports |
| --- | --- | --- |
| `clippy::undocumented_unsafe_blocks` | `restriction`, allow. On in the baseline | A block with no `// SAFETY:` comment directly above |
| `clippy::missing_safety_doc` | `style`, warn | A public `unsafe fn` with no `# Safety` section |
| rustc `unsafe_op_in_unsafe_fn` | warn in edition 2024, allow before | An unsafe operation in an `unsafe fn` that is not inside an `unsafe` block |

FAIL. All three fire. The last one is printed as `warning[E0133]`:

<!-- rust-expect: clippy::undocumented_unsafe_blocks, clippy::missing_safety_doc, E0133 -->
```rust
pub unsafe fn read_pair(ptr: *const u32) -> (u32, u32) {
    (*ptr, unsafe { *ptr.add(1) })
}
```

PASS. The contract is in the docs, and the block says why it holds:

```rust
/// # Safety
///
/// `ptr` must be aligned and point to two initialised `u32` values.
pub unsafe fn read_pair(ptr: *const u32) -> (u32, u32) {
    // SAFETY: the caller upholds the contract in the `# Safety` section.
    unsafe { (*ptr, *ptr.add(1)) }
}
```

In edition 2021 a bare `*ptr` inside an `unsafe fn` compiles in silence, because the lint is allowed there:

<!-- rust-edition: 2021 -->
```rust
unsafe fn read_at(ptr: *const u32) -> u32 {
    *ptr
}
```

Judgement: a `SAFETY` comment that says "this is safe" is an `#[allow]` with more words. Name the precondition and the line that checks it, and keep that check next to the block.

Edition 2024 also changed the syntax. [edition-2024.md](./edition-2024.md) owns these:

- `extern "C" { }` must be written `unsafe extern "C" { }`.
- `#[no_mangle]`, `#[export_name]` and `#[link_section]` must be written `#[unsafe(no_mangle)]` and so on.
- A reference to a `static mut` is denied by the `static_mut_refs` lint.

Source: [Keyword unsafe](https://doc.rust-lang.org/stable/std/keyword.unsafe.html), [Unsafe Rust](https://doc.rust-lang.org/stable/book/ch20-01-unsafe-rust.html), [Clippy lints](https://clippy.rust-lang.org/stable/index.html), [unsafe_op_in_unsafe_fn warning](https://doc.rust-lang.org/stable/edition-guide/rust-2024/unsafe-op-in-unsafe-fn.html)

## Safer tools before transmute and raw pointers

| Instead of | Use | Since |
| --- | --- | --- |
| `transmute` between bytes or bits and a number | `u32::from_le_bytes`, `from_be_bytes`, `from_ne_bytes`, `to_le_bytes`, `f32::to_bits`, `f32::from_bits` | |
| `transmute` to lengthen a lifetime | Nothing. Fix the ownership. | |
| `mem::zeroed()` or `mem::uninitialized()` for a value filled in later | `MaybeUninit<T>` | |
| `&x.field as *const T` on a packed or uninitialised place | `&raw const x.field`, `&raw mut x.field` | 1.82 |
| `*mut T` and `*ptr` for everything | `NonNull<T>` for a pointer that is never null. `ptr::read`, `ptr::write`, `read_unaligned` to move a value. | |
| `static mut` | An atomic, a `Mutex` in a plain `static`, `LazyLock` | `LazyLock` 1.80 |

FAIL. rustc's own `unnecessary_transmutes` lint names the safe function:

<!-- rust-expect: unnecessary_transmutes -->
```rust
fn read_len(header: [u8; 4]) -> u32 {
    // SAFETY: every bit pattern is a valid `u32`.
    unsafe { std::mem::transmute::<[u8; 4], u32>(header) }
}
```

PASS. The same job and its neighbours with no `transmute`, no `static mut`, and `unsafe` only where a raw read needs it:

```rust
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{LazyLock, Mutex};
use std::{mem::MaybeUninit, ptr::NonNull};

static REQUESTS: AtomicU64 = AtomicU64::new(0);
static NAMES: Mutex<Vec<String>> = Mutex::new(Vec::new());
static HOME: LazyLock<String> = LazyLock::new(|| std::env::var("HOME").unwrap_or_default());

fn read_len(header: [u8; 4]) -> u32 {
    REQUESTS.fetch_add(1, Ordering::Relaxed);
    u32::from_le_bytes(header)
}

fn make_pair() -> (u32, u32) {
    let mut slot = MaybeUninit::<(u32, u32)>::uninit();
    slot.write((1, 2));
    // SAFETY: `write` on the line above initialised the whole value.
    unsafe { slot.assume_init() }
}

#[repr(C, packed)]
struct Header {
    tag: u8,
    len: u32,
}

fn header_len(header: &Header) -> u32 {
    let len = &raw const header.len; // a plain `&header.len` is error E0793
    // SAFETY: `len` points into `header`, which is live. `read_unaligned` needs no alignment.
    unsafe { len.read_unaligned() }
}

fn swap_first(slice: &mut [u32], next: u32) -> Option<u32> {
    let slot = NonNull::from(slice.first_mut()?);
    // SAFETY: `slot` comes from a live `&mut u32`, so it is aligned, initialised and unaliased.
    unsafe {
        let old = slot.as_ptr().read();
        slot.as_ptr().write(next);
        Some(old)
    }
}
```

Miri is an interpreter that reports some undefined behaviour at run time. Its limits, from its own README: it needs a nightly toolchain, it tests only the execution it ran, it "has no access to most platform-specific APIs or FFI", and it cannot show that code is sound. Run `cargo +nightly miri test` on code with `unsafe` only if Miri is already installed. Do not install a toolchain to get it, and do not run `cargo +nightly` to find out, because rustup may start a download: the safe check is in [verification.md](./verification.md#conditional-checks). A clean Miri run is evidence, not proof.

Source: [mem::transmute](https://doc.rust-lang.org/stable/std/mem/fn.transmute.html), [MaybeUninit](https://doc.rust-lang.org/stable/std/mem/union.MaybeUninit.html), [NonNull](https://doc.rust-lang.org/stable/std/ptr/struct.NonNull.html), [Operator expressions](https://doc.rust-lang.org/stable/reference/expressions/operator-expr.html#raw-borrow-operators), [Disallow references to static mut](https://doc.rust-lang.org/stable/edition-guide/rust-2024/static-mut-references.html), [Miri README](https://github.com/rust-lang/miri/blob/master/README.md)

## Finding them

This searches a whole tree, for a review. `git grep` prints the file and the line with each hit, reads tracked files as they are on disk, and with `--untracked` also reads new files while still skipping what `.gitignore` names (so `target/` stays out). For the lines your own change added or removed, use the diff sweep in [verification.md](./verification.md#stub-sweep): it holds the same patterns.

```bash
HATCHES='unsafe|transmute|mem::forget|Box::leak|process::exit|#!?\[allow|#\[ignore|todo!|unimplemented!|unreachable!|\.unwrap\(\)|\.expect\(|let _ =|\.ok\(\);| as [iuf][0-9si]'
git grep --untracked -nE "$HATCHES" -- ':/*.rs'   # :/ is the repository root, also from a subfolder
```

Every hit is a question, not a verdict. Answer each one from the ranking table: is this the least bad option here, and does the code say why? No hit exits 1.

Source: [git-grep](https://git-scm.com/docs/git-grep)

## Checklist

- [ ] No `todo!`, `unimplemented!` or placeholder body is left in the diff, unless the user asked for a stub
- [ ] No `#![allow(...)]` was added to get a clean build. Each `#[expect]` names one lint and has a reason.
- [ ] No new `unused` or `dead_code` warning was hidden with `#[allow]` or a `_` prefix. The code was used or removed.
- [ ] No `as` between integer types where `From` or `TryFrom` exists
- [ ] No `let _ =` or `.ok();` drops a `Result` without a comment saying why the error does not matter
- [ ] No `unsafe`, `transmute`, `Box::leak`, `mem::forget` or `static mut` was added to get past a compiler error
- [ ] Every `unsafe` block has a `// SAFETY:` comment naming the precondition, and every `unsafe fn` has a `# Safety` section
- [ ] Every version-gated fix (`#[expect]` 1.81, `&raw` 1.82, `LazyLock` 1.80, `cast_signed` 1.87) fits the crate's `rust-version`
