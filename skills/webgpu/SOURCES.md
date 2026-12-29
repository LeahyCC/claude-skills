# Sources

Checked 2026-12-29. When a file changes, update its row here. Check dates live in this file only. Do not copy rules back into [SKILL.md](./SKILL.md).

## Contents

- Review record, 2026-12-29
- Review record, 2026-12-17
- By file
- How the code was checked
- Not confirmed from a primary source
- Overlap

## Review record, 2026-12-29

Every claim was checked again, or is listed under "Not confirmed" below, and every code block was run. Sources are the specs at gpuweb commit `375fd01` (28 December 2026). Only sections that changed are listed. Where this record and the one below disagree, this one wins.

| Section | What was wrong, and what it says now | Source |
| --- | --- | --- |
| scripts/wgsl-layout.mjs | Printed wrong offsets, with exit 0, for `@align(16u)`, `@align(0x20)` and `@align(N)`, and read commented-out code: a `/*` inside a `//` comment hid members, and a nested block comment let an old struct replace the real one. Accepted `@align(12)` and `@align(0)`. Missed a bad inner stride in an array of arrays. It now reads literals with a suffix or in hex, stops on anything else and on an `@align` that is not a power of 2, follows nested comments, stops on an unclosed one, and checks every array level. Five self-test cases added. | WGSL comments, `align`, memory layout and address space layout constraints. GPU and naga runs below. |
| errors-and-device-loss.md: `startGpu` | `stop()` during a recovery left a live device. So did a loss while the first `build` was still running, whether that `build` then resolved or rejected, and a `build` that failed for its own reasons. A rejected `requestDevice()` in a recovery was an unhandled rejection and never reached `onFatal`. Now a `build` that fails because of a loss leaves the recovery to finish, any other failure destroys the device and is reported once, and nothing is reported after `stop()`. | Run below |
| errors-and-device-loss.md and SKILL.md: after loss | "Every call is a no-op" missed `mapAsync()`, which rejects. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), Errors & Debugging. Run below |
| errors-and-device-loss.md: testing | `chrome://gpucrash` now confirmed. Added `Browser.crashGpuProcess` for scripts. | Run below |
| buffers-and-textures.md: detached view | The FAIL comment said `TypeError`. Reading a detached view gives `undefined` and throws nothing. | Run below |
| buffers-and-textures.md: alignment | Added two missing rules: `mapAsync` and `getMappedRange` offsets are multiples of 8, `copyBufferToBuffer` offsets and size are multiples of 4. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), `mapAsync`, `getMappedRange`, `copyBufferToBuffer`. Run below |
| canvas.md: texture expiry | Said the texture lasts until the next rendering update. The spec lets it expire in the next task, and Chrome does. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), `getCurrentTexture` note. Run below |
| canvas.md: size and React | The component drew its first frame before the scene had been sized, and painted a blank canvas on every resize step. It now draws from the observer. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), canvas context sizing. Run below |
| canvas.md: `usage` | Added that setting it drops the default `RENDER_ATTACHMENT`. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), `GPUCanvasConfiguration` |
| compute.md: bounds | 1000 elements in groups of 64 leaves 24 extra invocations, not 36. | Arithmetic: 16 x 64 - 1000 |
| compute.md: `linear_indexing` | Chrome 148, not 147. The post covers both versions. | [Chrome Status](https://chromestatus.com/features#webgpu), [BCD `WGSLLanguageFeatures.json`](https://github.com/mdn/browser-compat-data/blob/main/api/WGSLLanguageFeatures.json) |
| compute.md: atomics | "Only" `u32` and `i32` is out of date. `atomic-vec2u-min-max` adds `atomic<vec2u>`. | [Chrome 157-160](https://developer.chrome.com/blog/new-in-webgpu-157-160), WGSL atomic types. Run below |
| pipelines.md: immediates | Chrome 150, not 149. | Chrome Status, [BCD `GPURenderPassEncoder.json`](https://github.com/mdn/browser-compat-data/blob/main/api/GPURenderPassEncoder.json) |
| render-basics.md: texture origin | Said WebGL puts the bottom row of an image at (0, 0). It puts the top row there, as WebGPU does, unless `UNPACK_FLIP_Y_WEBGL` is set. What differs is a texture you rendered to, so that has its own row. | [WebGL 1.0 spec](https://registry.khronos.org/webgl/specs/latest/1.0/), `texImage2D`. Run below |
| setup.md: compatibility mode | Told readers to check `adapter.features`. A desktop adapter lists `core-features-and-limits` while its device has compatibility limits. Check the device, and request the feature to get core. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/), "a new device". [Chrome 146](https://developer.chrome.com/blog/new-in-webgpu-146). Run below |
| wgsl.md: inf and NaN | "Indeterminate" is out of date. Since 14 December 2026 it is a dynamic error, which can affect the rest of the shader. | [gpuweb pull 11112](https://github.com/gpuweb/gpuweb/pull/11112) |
| profiling.md: quantization | Chrome's page says 100 microseconds. Measured steps are 65,536 ns, and Dawn's mask is `0xFFFF0000`. | [Dawn `Constants.h`](https://github.com/google/dawn/blob/main/src/dawn/common/Constants.h). Run below |
| profiling.md: timer sketch | Destroying the device mid-read was an unhandled rejection. Now handled. | Run below |
| debugging-and-testing.md: Dawn test | `create([])` was not kept, and Node crashed in 3 of 3 runs. The package's README says Dawn lives only as long as that object. Keeping it passes 3 of 3. | [node-webgpu README](https://github.com/dawn-gpu/node-webgpu), Lifetime. Run below |
| debugging-and-testing.md: headless | Without `channel: 'chromium'` Playwright starts its headless shell, not Chrome. Also says the flags are for Linux. | [Playwright browsers](https://playwright.dev/docs/browsers). Run below |
| debugging-and-testing.md: TypeScript | 7.1.2 has the usage constants. 6.0.3 and 7.0.2 do not. None has `setImmediates`. | `lib.dom.d.ts` in each release |

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked on 2026-12-17.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md description, procedure, routing, traps, checklist | KEEP | Every trap and checklist item still matches the resources and the spec. No new trap rose to the entry file. | Resources below |
| README.md | REVISE | Coverage rows name immediates, transient attachments, and the TypeScript `lib.dom` clash. Counts unchanged: 10 resources, 1 script. | This file |
| setup.md: support table, Chrome rows | KEEP | Intel Gen12 Linux 144, NVIDIA Wayland 147, Windows ARM64 behind a flag, Imagination on Android 16 from 139, Samsung Xclipse TBD. | [gpuweb Implementation Status wiki](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) (edited 2 October 2026), [Chrome 147-148](https://developer.chrome.com/blog/new-in-webgpu-147-148) |
| setup.md: support table, Firefox row | REVISE | "macOS from 147" read as all Macs. Firefox ships on Apple silicon only (Tahoe from 145, all versions from 147). Intel Macs and Linux are Nightly only, Android behind a flag. | Wiki above, [MDN BCD `api/GPU.json`](https://github.com/mdn/browser-compat-data/blob/main/api/GPU.json) (Firefox notes: "does not support macOS on Intel", "Does not support Linux"), [Firefox 147 notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/147) |
| setup.md: support table, Safari row | KEEP | 26 on macOS, iOS, iPadOS, visionOS. Safari 26.1 to 27.3 added features and fixes, nothing that changes the row. | Wiki above, [Safari 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) |
| setup.md: "Since" caveat | REVISE | Added the Android WebView case: an app can turn web graphics off, and `requestAdapter()` then resolves to null. | [Chrome 157-160](https://developer.chrome.com/blog/new-in-webgpu-157-160) |
| setup.md: detect, fall back, adapter, device rejections | KEEP | `featureLevel`, `powerPreference`, `forceFallbackAdapter`, `TypeError` for features, `OperationError` for limits and for a consumed adapter all read again. | [WebGPU editor's draft](https://gpuweb.github.io/gpuweb/) (17 December 2026), adapter selection and `requestDevice` |
| setup.md: compatibility mode | KEEP, ADD | Still Android only in Chrome 146. ChromeOS and Direct3D 11 still "being explored". Added Chrome's `force-webgpu-adapter` flag for testing the path on a desktop. | [Chrome 146](https://developer.chrome.com/blog/new-in-webgpu-146), [Chrome 157-160](https://developer.chrome.com/blog/new-in-webgpu-157-160), BCD `options_featureLevel` |
| setup.md: default limits, features | KEEP | Every value in the table matches the spec's core and compatibility columns. All six listed features still in `GPUFeatureName` (25 values now). | Editor's draft, limits and `GPUFeatureName` |
| setup.md: old tutorials | KEEP | Nothing in the table came back. | Editor's draft |
| errors-and-device-loss.md | KEEP | `GPUDeviceLostReason` is still `"unknown"` and `"destroyed"` only. Error filters and async pipeline rejections unchanged. | Editor's draft source, [`spec/index.bs`](https://github.com/gpuweb/gpuweb/blob/main/spec/index.bs) |
| buffers-and-textures.md | KEEP | Usage flags, multiple-of-4 and 256 rules unchanged. | Editor's draft |
| wgsl.md: layout, uniform rule, `@align` | KEEP | 16-byte array stride in `uniform` without `uniform_buffer_standard_layout`, `@align(n)` as a multiple of `RequiredAlignOf`, f32 division 2.5 ULP, integer divide by zero gives the dividend. | [WGSL editor's draft](https://gpuweb.github.io/gpuweb/wgsl/) (17 December 2026), memory layout and accuracy sections |
| wgsl.md: address spaces | ADD | `immediate` address space, behind the `immediate_address_space` language extension. | WGSL editor's draft, variable declarations and language extensions |
| wgsl.md: extensions | REVISE | Language extension examples now name `linear_indexing` and `immediate_address_space`. Subgroups also shipped in Safari 27.3. | WGSL language extensions table, [Safari 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) |
| wgsl.md: uniformity, overrides, precision, untrusted shaders | KEEP | `derivative_uniformity` still the rule name and still filterable. | WGSL editor's draft |
| pipelines.md: async, explicit layouts, grouping, bundles | KEEP | Unchanged in the spec. | Editor's draft |
| pipelines.md: immediates | ADD | `var<immediate>`, `immediateSize` on the pipeline layout (multiple of 4, at most `maxImmediateSize`, default 64), `setImmediates` on pass and bundle encoders, every read slot set before a draw, cleared by `executeBundles`, `OperationError` for bad sizes. Chrome 149. | Editor's draft source (`setImmediates`, pipeline layout creation, render bundle state), [Chrome 149-150](https://developer.chrome.com/blog/new-in-webgpu-149-150), [Chrome 151-152](https://developer.chrome.com/blog/new-in-webgpu-151-152) |
| render-basics.md: coordinates, vertex, depth, culling, blending, MSAA, video | KEEP | Unchanged in the spec. | Editor's draft |
| render-basics.md: transient attachments | ADD | `TRANSIENT_ATTACHMENT`: usage exactly that plus `RENDER_ATTACHMENT`, 2D, one mip, one layer, empty `viewFormats`, `clear` and `discard`, never a resolve target or canvas usage. Chrome 146, Firefox 157. | Editor's draft source (texture creation, render pass attachments, canvas configure), [proposal](https://github.com/gpuweb/gpuweb/blob/main/proposals/transient-attachments.md), [Chrome 146](https://developer.chrome.com/blog/new-in-webgpu-146), [Firefox 157 notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/157) |
| canvas.md: configure table | REVISE | Added Chrome 155's `'srgb-linear'` and `'display-p3-linear'` color spaces. Defaults read again: `usage` `RENDER_ATTACHMENT`, `colorSpace` `"srgb"`, `alphaMode` `"opaque"`. | Editor's draft source, `GPUCanvasConfiguration`, [Chrome 155-156](https://developer.chrome.com/blog/new-in-webgpu-155-156) |
| canvas.md: frame loop, size, React, workers | KEEP | Unchanged. | Editor's draft |
| compute.md: built-ins | ADD | `global_invocation_index` and `workgroup_index`, both `u32`, compute only, behind `linear_indexing`. Chrome 147. naga 31.0.1 rejects them, so no WGSL block uses them. | WGSL editor's draft built-in values, [Chrome 147-148](https://developer.chrome.com/blog/new-in-webgpu-147-148) |
| compute.md: default limits | REVISE | `maxComputeWorkgroupSizeX` and `Y` drop to 128 in compatibility mode. The table only gave 256. | Editor's draft, limits table |
| compute.md: bounds, workgroup memory, barriers, atomics | KEEP | Unchanged. | WGSL editor's draft |
| profiling.md | KEEP | 100 microsecond quantization, removed by the developer-features flag. Timestamp writes unchanged. | [Chrome WebGPU developer features](https://developer.chrome.com/docs/web-platform/webgpu/developer-features) (published 2025-06-03) |
| debugging-and-testing.md: flags | ADD | `chrome://flags/#force-webgpu-adapter`. Other flags read again. | [Chrome 157-160](https://developer.chrome.com/blog/new-in-webgpu-157-160), [Chrome troubleshooting tips](https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips) (updated 2025-10-17) |
| debugging-and-testing.md: naga | REVISE | naga 31.0.1 (wgpu v31, 2026-12-05) still accepts the derivative uniformity case. Its changelog lists no uniformity change. | [wgpu v31.0.0 release](https://github.com/gfx-rs/wgpu/releases/tag/v31.0.0), [v31.0.1](https://github.com/gfx-rs/wgpu/releases/tag/v31.0.1), local run below |
| debugging-and-testing.md: capture tools | REVISE | WebGPU Inspector README now lists Firefox from the add-ons store and Safari Technology Preview as a work in progress. | [WebGPU Inspector](https://github.com/brendan-duncan/webgpu_inspector) |
| debugging-and-testing.md: Dawn in Node, headless Chrome | KEEP | `webgpu` 0.6.2 is still latest, still `create([])` and `globals`. Headless flags unchanged. | [npm `webgpu`](https://registry.npmjs.org/webgpu), [node-webgpu README](https://github.com/dawn-gpu/node-webgpu), [Supercharge Web AI model testing](https://developer.chrome.com/blog/supercharge-web-ai-testing) |
| debugging-and-testing.md: how it was checked | ADD | TypeScript 6.0.3 and 7.1.2 `lib.dom` declare part of WebGPU and clash with `@webgpu/types` 0.1.74 without `skipLibCheck`. | Local run below |
| scripts/wgsl-layout.mjs | KEEP | Layout rules unchanged. Self-test passes. | WGSL memory layout |

## By file

| Claim home | Checked against |
| --- | --- |
| [setup.md](./resources/setup.md) | WebGPU editor's draft, 17 December 2026: `SecureContext`, `requestAdapter` options and null result, adapter consumed after one device, `requiredFeatures` `TypeError`, `requiredLimits` `OperationError`, default limits for core and compatibility, `GPUFeatureName` list, `maxInterStageShaderVariables`. W3C Candidate Recommendation Draft, 16 November 2026. gpuweb Implementation Status wiki, edited 2 October 2026 (per-OS and per-GPU rollout). MDN browser-compat-data 8.1.14 (`api/GPU.json`, `OffscreenCanvas` `webgpu_context`, `options_featureLevel`). Chrome "What's New in WebGPU" 121, 133 (`featureLevel`, `@align` rule), 140, 144, 146 (compatibility mode on Android, other platforms being explored), 147-148 (NVIDIA on Wayland), 157-160 (`force-webgpu-adapter`, Android WebView switch). Firefox 141 and 147 release notes. WebKit blog 16993 (Safari 26, including visionOS). three.js WebGPURenderer manual (`forceWebGL`). Babylon.js WebGPU support page. |
| [errors-and-device-loss.md](./resources/errors-and-device-loss.md) | WebGPU editor's draft: error filters, `popErrorScope`, `uncapturederror` queued and throttleable, invalid-object propagation, `GPUPipelineError` for async pipelines, `GPUDeviceLostReason` (`unknown`, `destroyed`), no errors after loss, consumed adapters reject and expired adapters give lost devices. Brandon Jones, "WebGPU device loss best practices" (toji.dev, not normative). |
| [buffers-and-textures.md](./resources/buffers-and-textures.md) | WebGPU editor's draft: usage flags, `MAP_READ` with `COPY_DST` only, `MAP_WRITE` with `COPY_SRC` only, multiple-of-4 rules, `writeBuffer` element vs byte units, map state and submit validation, `unmap` detaching, `destroy` unmapping, 256 rules for offsets, buffer-texture copies and query resolve, no alignment for `writeTexture`, `copyExternalImageToTexture` usages and `flipY`, no mipmap generation in the API, zero-initialized resources. |
| [wgsl.md](./resources/wgsl.md) | WGSL editor's draft, 17 December 2026: alignment and size table, uniform 16-byte stride rule, `@align(n)` must be a multiple of the required alignment, address spaces including `immediate`, uniformity rules and `derivative_uniformity` filter, overrides, enables and language extensions, precision, no recursion, no 64-bit types, out-of-bounds outcomes. WebGPU spec: zero-initialized memory including workgroup memory. Chrome 133 (`@align`), 134 (subgroups), 144 (`uniform_buffer_standard_layout`). Safari 27.3 (subgroups). |
| [pipelines.md](./resources/pipelines.md) | WebGPU editor's draft: async creation resolves when ready, sync may compile late, auto layouts cannot be shared, `maxBindGroups` 4, render bundles, immediate data (`immediateSize`, `maxImmediateSize`, `setImmediates` validation, slot tracking, bundle reset). WGSL draft: immediate data variables. Chrome 149-150 (immediates), 151-152 (`OperationError`). Brandon Jones, "WebGPU bind group best practices" (toji.dev, not normative). |
| [render-basics.md](./resources/render-basics.md) | WebGPU editor's draft: coordinate systems (NDC Y up and Z 0..1, framebuffer Y down, texture origin at the first texel, match DirectX), near plane is application specific, `frontFace` `ccw` and `cullMode` `none` defaults, `depthWriteEnabled` required for depth formats and `depthCompare` required with depth writes, `sampleCount` 1 or 4, resolve target rules, `alphaToCoverageEnabled` rules, external texture expiry for `HTMLVideoElement` and `VideoFrame`, `TRANSIENT_ATTACHMENT` rules. Transient attachments proposal. Chrome 146, Firefox 157 (transient attachments). WGSL draft: `texture_external`, `textureSampleBaseClampToEdge`. Chrome "From WebGL to WebGPU" (updated 2025-09-16). webgpu-samples `reversedZ` and `helloTriangleMSAA`. |
| [canvas.md](./resources/canvas.md) | WebGPU editor's draft: `GPUCanvasConfiguration` defaults, `getCurrentTexture` expiry at the rendering update and on resize or configure, `unconfigure`, worker presentation and `requestAnimationFrame` in dedicated workers, `maxTextureDimension2D`. Chrome 155-156 (linear color spaces). MDN `GPUCanvasContext.configure`. MDN browser-compat-data `ResizeObserverEntry.devicePixelContentBoxSize`. Chrome 140 post: `bgra8unorm-storage`. React Strict Mode double effects is React's documented behavior. |
| [compute.md](./resources/compute.md) | WebGPU editor's draft: compute limits for core and compatibility, robust access. WGSL editor's draft: built-ins including `global_invocation_index` and `workgroup_index`, `@workgroup_size` with overrides, barriers, atomic types and address spaces. Chrome 147-148 (`linear_indexing`). |
| [profiling.md](./resources/profiling.md) | WebGPU editor's draft: `timestampWrites`, nanosecond `u64` values, coarsened precision, values may be negative or non-monotonic, `resolveQuerySet` 256 offset and `QUERY_RESOLVE`. Chrome WebGPU developer features page (published 2025-06-03): 100 microsecond quantization, removed by the developer-features flag. |
| [debugging-and-testing.md](./resources/debugging-and-testing.md) | Chrome WebGPU troubleshooting tips (updated 2025-10-17): `chrome://gpu`, flags. Chrome 157-160: `force-webgpu-adapter`. Chrome "Supercharge Web AI model testing": headless flags. `webgpu` npm package 0.6.2 (Dawn for Node, maintained by Chrome's WebGPU team). naga-cli 31.0.1 (wgpu project). WebGPU Inspector repository (community). TypeScript 6.0.3 and 7.1.2 `lib.dom`, probed locally. |
| [scripts/wgsl-layout.mjs](./scripts/wgsl-layout.mjs) | WGSL editor's draft memory layout rules and the uniform address space rules. |

## How the code was checked

### 2026-12-29, on Windows with an NVIDIA GPU

Chromium 161.0.8219.4 (Playwright 1.66.1, full browser, headless), Edge 159, Node 26, `webgpu` 0.6.2, naga 31.0.1. The TypeScript and WGSL blocks were taken word for word from the markdown and wrapped in the declarations they assume.

| Check | Result |
| --- | --- |
| Every TypeScript block, `tsc --strict` 7.1.2 and 6.0.3 with `@webgpu/types` 0.1.74 | Pass. A misspelled property fails it. |
| 31 page samples covering every TypeScript and WGSL block except the Dawn test and the launch sample, in Chromium and in Edge. Results were read back as pixels or buffer values. | Same result in both, apart from timer values. The faults above came from these and from seven harder tests. All pass after the fixes. |
| FAIL examples: mappable storage buffer, cached canvas texture, shared auto layout, truncated dispatch, packed `vec3`, `textureSample` in a branch, view after `unmap()` | Each fails for the reason given, except the last, now corrected |
| React component under Strict Mode | One live device while mounted, none after unmount, loop stopped |
| Worker example | Ten frames drawn, pixels seen on the main page |
| Immediates, transient attachments, MSAA, depth, blending, video frames | Correct pixels, no errors |
| 85 single-rule probes (limits, alignment, immediates, transient, WGSL errors, calls after `destroy()`) | Match the text, except the rows above |
| GPU process crash, by `chrome://gpucrash` and by `Browser.crashGpuProcess` | `lost` resolved with `'unknown'` and `startGpu` rebuilt |
| `startGpu` when `build` rejects, in Chromium and Edge: a real GPU process crash while the first `build` awaited `mapAsync()`, and seven simulated cases (loss or its own error, first build or recovery, `stop()` in between, the retry cap) | One live device after a recovery, none after `stop()` or a reported failure |
| Texture origin in WebGL2 and WebGPU, uploaded and rendered | As the new table says |
| Dawn test in Vitest 5.1.2 | Passes. With one workgroup too few, it fails. |
| `wgsl-layout.mjs` on two new structs, against the GPU | All 8 members at the printed offsets. The old script fails all five new self-test cases. naga agrees with the script on which comment and `@align` cases are valid. |
| `check-wgsl-snippets.mjs`, `layout-selftest.mjs` | 9 compiled, 3 skipped, 0 failed. Pass. |
| Links in this skill | All resolve |

### 2026-12-17, on Windows with Node 26 and naga-cli 31.0.1

| Check | Result |
| --- | --- |
| Every WGSL block in the skill, with naga 31.0.1 (`check-wgsl-snippets.mjs`) | 9 compiled, 3 skipped as fragments, 0 failed. Includes the new `var<immediate>` block. |
| The derivative uniformity FAIL example, wrapped in a fragment shader, with naga 31.0.1 | Accepted, as with 30.0.1. The skill's warning about naga stands. |
| `global_invocation_index` in a compute shader, with naga 31.0.1 | Rejected as an unknown built-in, so compute.md describes it in prose only |
| New TypeScript (immediates, transient usage) with `tsc --strict` 6.0.3 and 7.1.2 against `@webgpu/types` 0.1.74 | Pass with `skipLibCheck`. Without it, both compilers report duplicate WebGPU declarations between `lib.dom` and `@webgpu/types`. Against `lib.dom` alone, `GPUTextureUsage`, `immediateSize` and `setImmediates` are missing. |
| `layout-selftest.mjs` | Pass |

The snippet check had reported "0 compiled" and passed on this Windows checkout, because `core.autocrlf` gives CRLF endings and its pattern only matched `\n`. It now normalizes line endings and fails when it finds no blocks. A deliberately broken snippet still fails it.

### 2026-10-22, on an Apple GPU (Metal) with Node 24

| Check | Result |
| --- | --- |
| TypeScript examples in setup, errors, buffers, profiling, canvas (React), render-basics, and the Dawn test in debugging-and-testing, `tsc --strict` against `@webgpu/types` 0.1.74. Fragments were wrapped in declarations for the names they assume. | Pass |
| All 11 WGSL snippets, compiled with naga 30.0.1 and with Dawn (`webgpu` 0.6.2). Fragments were wrapped in the declarations they assume. | Pass, except the uniformity FAIL example, which Dawn rejects as intended. naga accepted it. |
| Compute step with 1000 particles (not a multiple of 64), read back with `readResults` | All 1000 moved |
| Workgroup reduction over 1000 values | Sum 1000 |
| Timestamp timer sketch on a small pass | Read real timestamps. Start equaled end, so the sample was dropped as written. |
| Second `requestDevice` on one adapter | Rejected with `OperationError` |
| `wgsl-layout.mjs` against the three layout examples in the WGSL spec | Every offset and size matches. Uniform checks flag the spec's invalid cases and pass its valid ones. |
| `wgsl-layout.mjs` against a real GPU: a shader writes markers into 9 members of the spec's struct B | All 9 land at the offsets the script printed |

Model tasks: six paired tasks and twenty selection prompts ran on 2026-10-22. On Opus the skill scored 19 of 19 against 15 of 19 without it. Sonnet scored 18 against 16, and Haiku 12 against 9. On Opus it loaded on 9 of 10 relevant prompts and 0 of 10 others. Details are in `reviews/webgpu/validation.md`. The description did not change on 2026-12-17, so selection was not rerun.

Not run: Safari, Firefox, Android, any mobile GPU, and the headless flags on a Linux machine. A real out-of-memory error was not triggered, so the half-size path in `createTarget` ran on a simulated one. Two larger compute runs crashed inside the Dawn Node package on 2026-10-22. The dropped `create([])` found on 2026-12-29 crashes the same way and is the likely cause, but those runs were not repeated.

## Not confirmed from a primary source

These are kept, and labeled where they appear.

- **Firefox WebGPU in `OffscreenCanvas` on macOS.** Compat data for `OffscreenCanvas` still says Windows only, while `GPU.json` lists Apple silicon Macs from 145 and 147. Neither source covers workers on Mac directly.
- **Immediates and transient attachments outside Chrome and Firefox.** No Safari release notes mention them. The skill tells readers to detect both.
- **Workgroup size 64 as a starting point.** Community practice. No spec states it.
- **Compressed texture families by device class** (BC on desktop, ETC2 or ASTC on mobile). General practice. Check `adapter.features` on the device.
- **WebGPU Inspector browser support.** From its repository, not tested.
- **Xcode, PIX, and RenderDoc captures.** General practice. None was opened for this skill.
- **Speed remarks with no source:** workgroup memory is usually faster than storage, hot atomics serialize, labels are free in production.

## Overlap

`spa-performance` owns whether WebGPU is the right fix, frame measurement, and when to move rendering or video decode to a worker. Its off-thread resource points here for API correctness. Engine and library skills (three.js, TypeGPU) own code where the library holds the device.
