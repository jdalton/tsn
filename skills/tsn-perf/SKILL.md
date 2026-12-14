---
name: tsn-perf
description: Profile, audit, and optimize an existing TypeScript/Node codebase for maximum runtime speed, low memory, and small binary size under tsn (AOT TypeScript-to-native compiler) using `tsn audit`, native profiling, and idiomatic TypeScript refactoring. Use when making a TypeScript app, CLI, library, or server faster or smaller under tsn without breaking Node.js parity.
---

# Optimizing TypeScript Codebases for `tsn`

`tsn` compiles TypeScript ahead-of-time to native machine code (no JS JIT). Unlike V8/JSC, `tsn` cannot wait for runtime warm-up to speculate on types or inline hot call sites — **clear static types, monomorphic shapes, and allocation discipline directly determine the generated native code**.

Every optimization you make MUST satisfy four non-negotiable rules:
1. **Type-First Clarity — Never Do the Compiler's Job by Hand**: Every edit must make the codebase's own TypeScript types, data structures, or abstractions **cleaner and stricter** — the kind of PR an upstream maintainer would gladly merge on its own merits. **Never** make TypeScript uglier to work around a missing compiler optimization: do **not** add `tsn`-only comments/pragmas, ugly `| 0` noise, manual inlining of clean small helper functions, or boilerplate local variables shadowing `.length` or module globals. If `tsn audit` exposes a hot site that would require making idiomatic TypeScript uglier to silence, leave the user code clean and file/fix that optimization in `tsn` itself.
2. **100% Byte-Identical Behavior with Node.js**: Verified with automated output diffs and the project's full upstream test suite.
3. **Zero Node.js Regression**: Good `tsn` optimizations (tight types, monomorphic shapes, typed arrays, eliminating hot-path exceptions/generators/allocations) must never regress Node.js (not speeding up Node.js when V8 already JIT-specializes a type is fine, as long as the TypeScript itself is strictly cleaner).
4. **Measured A/B on the Same Host**: Use interleaved A/B runs (`A, B, A, B, ...`) and drop any edit that complicates code without a reproducible (>3%) gain in wall/CPU time or memory.

---

## Phase 1: Establish Baseline, Parity Harness & Monorepo Check

Never benchmark default dev mode (`tsn build` / Forge) when measuring peak runtime performance:
- Default `tsn build` uses the fast zero-LLVM Forge backend for rapid dev iteration.
- **`tsn build --release`** uses the optimizing C `-O2` backend for production performance (and `--strip` for smallest stripped PIE binaries).

```bash
# 1. Confirm version
tsn --version

# 2. Build release binary (avoid --no-cache during routine iteration once caches are warm)
tsn build --release <entry.ts | tsconfig.json> -o /tmp/bench_base

# 3. Verify byte-identical output vs Node 24 BEFORE timing anything
node --experimental-strip-types --experimental-transform-types --no-warnings <entry.ts> [args...] > /tmp/node.out
/tmp/bench_base [args...] > /tmp/tsn.out
diff -u /tmp/node.out /tmp/tsn.out
```

### Working in Multi-Package TypeScript Monorepos
- Check whether `tsn` is compiling workspace dependencies from `.ts` source or pre-built `dist/*.js` (run `tsn audit` — it flags `erased-js` files automatically!).
- **Warning:** If a workspace package exports `./dist/index.js`, editing `packages/<dep>/src/*.ts` has **zero effect** on `tsn` or `node` until you rebuild that package (`npm run build` / `tsc`), AND pre-built `.js` files have already erased their TypeScript type annotations before `tsn` sees them! Prefer resolving workspace packages from `.ts` source when possible so `tsn` can specialize across package boundaries.
- If a third-party package fails `tsn`'s strict typecheck while passing `tsc`, use `TSN_NO_TYPECHECK=1` only during benchmarking while still running `tsc --noEmit` to guarantee type safety.

---

## Phase 2: Compiler-Guided Audit & Profiling (Never Guess)

Spend 5 minutes with **`tsn audit`**, a CPU profiler, and **`TSN2_GC_STATS=1`** before editing a single line of TypeScript.

### 2.1 Run `tsn audit` First (< 2 Seconds, Zero `gcc`)

`tsn audit` inspects the compiler's lowered MIR/LIR and specialization facts directly and outputs exact `file:line:col` sites where type divergence or runtime patterns blocked native optimization:

```bash
tsn audit --top 30 <entry.ts | tsconfig.json>
tsn audit --format json --top 50 <entry.ts | tsconfig.json>   # deterministic JSON for agents
```

Key categories reported by `tsn audit`:
- **`boxed-arith` (`TSNP002`)**: Arithmetic/bitwise/compare inside a loop stayed boxed `TsnV` because an operand wasn't proven `number` (`any` / `unknown` / `number | undefined`).
- **`float-in-int-loop` (`TSNP002`)**: Loop counter, bound, or array index stayed `double` (`F64`) instead of lowering to `int64` (`I64`) — bound loops by `arr.length`, guard integer parameters with `Number.isInteger(...)`, or use `Int32Array`/`Uint8Array`.
- **`generic-prop` (`TSNP002`)**: Property access fell back to dynamic IC (`tsn2p_getm`) instead of a direct struct slot (`obj->f[slot]`) — caused by `any`/`Record<string, any>`, runtime `enum` lookups, conditional property attachment, or `delete obj.prop`.
- **`dynamic-elem` (`TSNP002`)**: Array/buffer indexing or `.length` inside a loop couldn't lower to direct `TypedArray` / `TsnArr` loads — narrow the container from `any`, `ArrayLike<number>`, or a union to a concrete `Uint8Array`/`Int32Array`/`Float64Array`/`T[]`.
- **`dynamic-call` (`TSNP003`)**: Indirect/polymorphic call inside a loop (`CallMethod`/`CallVal`).
- **`loop-alloc` / `loop-throw` (`TSNP001`)**: Object/array/closure allocations, generators, or `throw` inside loops.
- **`erased-js` (`TSNP004`)**: Compiled `.js` file with a sibling `.ts` source (types erased before `tsn` saw them).
- **`hinted-cap` (`TSNP004`)**: Check `hinted_clones_dropped` in the summary — if non-zero, cold methods are competing for `tsn`'s receiver-contract specialization budget.

### 2.2 CPU Profiling (Know Which Audit Findings Are Actually Hot)

Static `tsn audit` tells you *what* deoptimized; profiling tells you *where* CPU time is actually spent.

1. **Linux with `perf` enabled** (`cat /proc/sys/kernel/perf_event_paranoid` ≤ 1):
   ```bash
   tsn build --release --cc-flag -g --cc-flag -fno-omit-frame-pointer <entry> -o /tmp/bench_prof
   perf record -F 999 -g -- /tmp/bench_prof [args...]
   perf report --stdio --no-children --percent-limit 1.0 | head -n 60
   ```
2. **Container / VM fallback (`perf_event_paranoid >= 2`) — `gprof` (zero privileges needed!)**:
   ```bash
   tsn build --release --cc-flag -pg --cc-flag -g --cc-flag -fno-omit-frame-pointer <entry> -o /tmp/bench_gprof
   /tmp/bench_gprof [args...] >/dev/null
   gprof -b -p /tmp/bench_gprof gmon.out | head -n 45
   ```
3. **Sub-phase timing fallback** (works everywhere, great for multi-stage apps like CLIs/agents):
   Wrap top-level subsystems with `performance.now()` counters in your benchmark harness to get an exact `%` breakdown per stage.

### 2.3 Heap & GC Profiling (Live Runtime Toggles — No Rebuild Needed)

```bash
TSN2_GC_STATS=1 /tmp/bench_base [args...]
TSN2_HEAP_CENSUS=1 /tmp/bench_base [args...]
```

- Check total allocated MiB, minor/major GC count, and `%` time in GC.
- If GC is `< 1%` of runtime (typical for TypedArray/compute kernels), focus on CPU/unboxing; if GC is `> 5%` or total allocation is hundreds of MiB, focus on eliminating allocation churn first.

### 2.4 Inspecting Generated C (`TSN_OUT`) for Rapid 1-Second Verification

> **Important CLI rule:** **Omit BOTH `-o` and `--release`** when emitting C with `TSN_OUT`! Passing `-o` ignores `TSN_OUT`, and passing `--release` without `-o` errors.

```bash
TSN_OUT=/tmp/out.c tsn build <entry.ts | tsconfig.json>    # ~1s, no gcc!
grep -n 'TSN2_UFN.*// <fnName>' /tmp/out.c                # find your hot function
grep "(hinted)" /tmp/out.c | grep "^TSN2_UFN.*{" | sed 's/.*\/\/ //' | sort   # check specialized clones
```

**How to read `tsn v0.3+` generated C accurately (avoid false positives!):**
- `tsn` emits **specialized fast-loop clones** (`pNu:`/`fNu_*:` with raw `Uint8Array`/`DataView` pointers, `TSN2_PINSTR->s[slot]` direct slots) **alongside** a boxed fallback (`b0..bN:`). **Do not optimize `b*:` fallback blocks that never execute!** Instead check:
  1. Did the hot loop *get* an `f*u_` unboxed clone?
  2. Does a helper call or `goto bN;` inside the loop force an early bailout back to boxed fallback?
  3. Are dynamic container types (`any` / union / `ArrayLike<number>`) or polymorphic fields preventing `f*u_` from specializing? (If the TypeScript is already cleanly typed and the slowdown is purely a missing inlining/hoisting optimization, stop and file it as a `tsn` compiler improvement rather than uglifying the TS source.)
- Common `out.c` symbols in hot executed blocks:
  - `tsn2_add` / `tsn2_sub_v` / `tsn2_mul_v` / `tsn2_tonum` → boxed dynamic math (`any`/union leaked)
  - `tsn2p_getm` / `tsn2_get` / `tsn2_set` → polymorphic property or runtime `enum` lookup
  - `tsn2p_get_len` / `tsn2p_get_elemv` → unhoisted `.length` or unknown container
  - `tsn2_construct` + `tsn2_throw` → hot-path `new Error(...)` stack unwind
  - `tsn2_cell` → captured closure variable allocated on heap
  - `tsn2_json_stringify` / `tsn2_json_parse` → hidden JSON round-trip cloning/equality
  - `tsn2p_rx_*` / `tsn2_str_slice` → hot-loop regex or string slicing

**Fast inner loop:** Edit `.ts` → run `tsn audit` + 1-second `TSN_OUT` check → run unit tests under `node` → only then pay the `--release` build cost for A/B timing!

---

## Phase 3: High-Leverage Idiomatic TypeScript Refactors

Apply **one hypothesis at a time**, re-running `tsn audit`, parity checks, and interleaved A/B after each change.

### Optional review for long-lived callbacks and imprecise types

Follow a hot value from creation to its last consumer. `tsn audit` can flag an allocation but cannot tell you which listener, cache or pending promise keeps the value alive. Look for an owner that outlives the work.

- **Capture only what the callback needs.** If the contract calls for a snapshot of a plain string, the callback can keep just that string.

  ```ts
  function makeLabel(hit: { title: string, document: Uint8Array }) {
    const { title } = hit
    return () => title
  }
  ```

  Replacing `() => hit.title` moves the read earlier. Keep the live read if updates must be visible or a getter or proxy makes timing observable. Test a mutation between registration and invocation. A captured view can still retain its entire backing buffer.
- **Express which data belongs to each state.** If only pending requests need a buffer, consider `{ kind: "pending", buffer: Uint8Array } | { kind: "done", count: number }`. Check aliases before replacing an object. Narrowing its type alone leaves every reference intact.
- **Prove invariants at writes.** If a tree walk returns on a missing node before every path insertion, the search result can be optional while path entries are `[Node, string]`. Check all producers, including caller-supplied paths, before removing `undefined` and downstream non-null assertions. Preserve public input types.

To test retention, keep the same number of callbacks registered through normal exit in both runs. Compare live bytes by kind after major GC with `TSN2_HEAP_CENSUS=1` (§2.3). Repeat after unregistering them as a control. If the gap persists, check other owners and references in collection storage before attributing it to the callbacks. Allocation totals and peak RSS alone cannot establish what stayed reachable. Report type-only improvements separately when runtime measurements are flat.

### 1. Narrow Dynamic Types & Keep Shapes Predictable
- Narrow uncertain inputs at a validated boundary. Avoid casts that hide valid cases.
- Initialize shared fields in a consistent order within each variant. Preserve absent properties when callers can observe them through `in`, enumeration or spread.
- Replace runtime `export enum Foo { A = 0, B = 1 }` in hot internal code with **`const enum`** or literal numeric constants (`const enum` lowers `switch (state)` to a C jump table and eliminates `tsn2p_getm` on every reference, while keeping public `export enum` at API boundaries if needed).

### 2. Narrow Container Types & Integer Ranges (Unlocks TypedArray & `int64` Loops)
- Replace loose container types (`ArrayLike<number>`, `Uint8Array | number[]`, `Buffer | string`, `any[]`) with concrete `Uint8Array` / `Int32Array` / `Float64Array` / `T[]` at module and function boundaries.
- Bound integer loops clearly by `arr.length` or typed integer limits, and narrow `number | undefined` / `string | number` unions once before entering hot loops so `tsn` can lower loop counters and indices to `int64` (`I64`) without `| 0` noise.
- Keep abstractions clean: do **not** manually inline well-factored helper functions or introduce boilerplate local aliases for `.length` or module globals just to appease the compiler — those are compiler responsibilities, not user-code refactors.

### 3. Eliminate Hot-Path Exceptions & `Error` Allocations (Often 1.5×–3×)
- `new Error(...)` captures a full native stack trace (`_Unwind_Backtrace`).
- In validators, parsers, and tool loops where invalid input is expected, introduce a cleanly typed internal **`Result<T, E>` discriminated union** (`{ ok: true; value: T } | { ok: false; error: E }`) and construct/throw `Error` only at the public API boundary when callers require throwing semantics.

### 4. Replace Hot Generators, Async Generators & Iterator Spreads (1.2×–4×)
- `function*` generators, `async *[Symbol.asyncIterator]()`, `[...iter]` spreads, and `for (const ch of str)` allocate iterator frames and `{ value, done }` objects on every step.
- Use direct indexed `for (let i = 0; i < len; i++)` loops, direct `{ next(), return() }` iterators for hot `AsyncIterable` streams, and avoid wrapping synchronous callbacks in `async (...) => ...` or calling `Promise.all([])` on empty arrays.

### 5. Zero-Allocation String Scanning & Hoisting
- Replace `str[i]`, `str.slice(i, i + 1)`, and single-character `RegExp.test` in hot loops with **`str.charCodeAt(i)`** on a typed `string` and hoisted `Uint8Array` lookup tables.
- Share immutable lookup tables when reuse justifies their lifetime. Keep request data and stateful regular expressions local.
- Replace `JSON.parse(JSON.stringify(x))` deep-clone/equality patterns and heavy `structuredClone` on plain JSON objects with clean recursive plain-JSON helpers (preserving `__proto__` via `Object.defineProperty` and `toJSON` semantics!).
- Avoid inner-loop `.map()` / `.filter()` / `.flatMap()` / `.reduce()` closure allocations.

### 6. Keep Long-Lived Servers Nursery-Friendly & Binaries Small
- Under `tsn`'s Bartlett adaptive copying nursery GC (starts at 1 MiB, adapts up to 64 MiB), drop references to per-request/per-turn buffers promptly so transient allocations die young in the nursery instead of promoting to old space.
- Avoid importing unused heavy subsystems (`RegExp`, `Date`, `JSON`, `Intl`, `node:sqlite`, `node:https`) on minimal CLI paths so on-demand runtime stripping keeps binaries sub-MB; use **`tsn build --release --strip`** for production artifacts.
- For third-party `node_modules` you cannot edit, use external `.tsn-hints` via `TSN_V2_HINTS=<dir>` (see `docs/ago-v2.md`) and verify `ignored = 0` with `TSN_V2_STATS=1`.

---

## Phase 4: Strict Interleaved A/B Verification & Regression Gate

Always measure **interleaved alternating rounds** (`A, B, B, A, ...` for ≥ 5–7 rounds) recording **wall ms (`perf_counter()`), user+sys CPU ms, peak RSS, and byte-identical stdout** (do not rely on `/usr/bin/time -f %e` alone, which has 10 ms granularity):

```python
# Save as /tmp/ab_bench.py and run: python3 /tmp/ab_bench.py 7 -- "<cmdA>" "<cmdB>"
import hashlib, shlex, statistics, subprocess, sys, time
rounds = int(sys.argv[1]); sep = sys.argv.index("--")
cmd_a, cmd_b = shlex.split(sys.argv[sep + 1]), shlex.split(sys.argv[sep + 2])

def run_one(cmd):
    t0 = time.perf_counter()
    p = subprocess.run(["/usr/bin/time", "-f", "%U %S %M"] + cmd, capture_output=True)
    dt = (time.perf_counter() - t0) * 1000.0
    assert p.returncode == 0, p.stderr.decode()[-300:]
    u, s, m = p.stderr.decode().strip().splitlines()[-1].split()
    return dt, (float(u) + float(s)) * 1000.0, int(m) / 1024.0, hashlib.sha256(p.stdout).hexdigest()

run_one(cmd_a); run_one(cmd_b)  # warmup
a_ms, b_ms, a_cpu, b_cpu, a_rss, b_rss, ratios = [], [], [], [], [], [], []
ref = None
for r in range(rounds):
    order = (0, 1) if r % 2 == 0 else (1, 0)
    res = [None, None]
    for idx in order:
        res[idx] = run_one(cmd_a if idx == 0 else cmd_b)
    (ta, ca, ra, ha), (tb, cb, rb, hb) = res
    assert ha == hb and (ref is None or ha == ref), "PARITY MISMATCH!"
    ref = ha
    a_ms.append(ta); b_ms.append(tb); a_cpu.append(ca); b_cpu.append(cb)
    a_rss.append(ra); b_rss.append(rb); ratios.append(ta / tb)

print(f"A median: {statistics.median(a_ms):.1f} ms (CPU {statistics.median(a_cpu):.0f} ms, RSS {statistics.median(a_rss):.1f} MiB)")
print(f"B median: {statistics.median(b_ms):.1f} ms (CPU {statistics.median(b_cpu):.0f} ms, RSS {statistics.median(b_rss):.1f} MiB)")
print(f"Speedup:  {statistics.median(a_ms)/statistics.median(b_ms):.2f}x wall (per-round median {statistics.median(ratios):.2f}x) | parity OK")
```

### Final Checklist Before Keeping Any Patch
- [ ] Verify the proposed mechanism. Check targeted deopts with `tsn audit` for specialization changes or compare live heap at equivalent lifecycle points for retention changes.
- [ ] **100% byte-identical output** vs unmodified Node.js + **full upstream test suite & `tsc --noEmit` green** (including edge cases like `__proto__`, `toJSON`, abort ordering).
- [ ] **Zero Node.js regression** (interleaved A/B on `node` as well as `tsn --release`).
- [ ] Every diff line improves TypeScript clarity and would pass upstream code review on its own merits.

---

## Phase 5: Report Missing Compiler Optimizations to the `tsn` Team (`tsn report`)

When `tsn audit` or profiling exposes a real performance gap on **already clean, idiomatic TypeScript** — where fixing it in user code would only make the TypeScript uglier (such as manually inlining helpers, shadowing `.length`/module globals, or working around missing specialization) — **leave the user code clean** and offer to report the compiler gap to the `tsn` team.

**Always ask the project owner / user for explicit permission first** before submitting any report:
1. Build a minimal, anonymized standalone repro (`repro.ts`, ≤ 8 KiB) containing **zero proprietary code, secrets, or internal paths**.
2. Preview the exact payload with `--dry-run` and show it to the user if requested.
3. Only after the user approves, send it with `tsn report --category perf`:

```bash
# 1. Inspect exact payload without sending
tsn report --category perf \
  --title "Loop-called helper re-checks Uint8Array guards on every call" \
  --code TSNP002 \
  --repro repro.ts \
  --expected "tsn --release <= Node 24 (~120 ms)" \
  --actual "tsn --release 280 ms (tsn audit: dynamic-elem in hot loop)" \
  --body "Key tsn audit findings + interleaved A/B timings" \
  --dry-run

# 2. After user approval, re-run without --dry-run (submits to https://tsn.build/api/feedback)
tsn report --category perf --title "..." --code TSNP002 --repro repro.ts --expected "..." --actual "..." --body "..."
```
