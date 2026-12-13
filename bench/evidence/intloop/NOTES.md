# intloop (two pure-integer loops: a multiply-modulo PRNG + counting even numbers; accumulate-modulo)

Data: `results.txt`. w-perf's out_wperf.c and master's out.c are byte-for-byte identical (all variables are already int64).

Baseline: w-perf 156.3 | master 156.0 | Go 128.5 | Node 780.0. Gap 27.8 ms.

Hot path: only main's two loops. Side by side (asm/loops.txt):
- First loop, gcc: the remainder uses the multiplicative inverse (`mul %r8` + correction), then `test $0x1,%dl; jne` — a **conditional jump**, skipping
  `cmp %r9,%rdi; setle %al; add %rax,%rdi` (this is the saturating increment of `acc += (acc < 2^53)`). x's parity is pseudo-random, so this jump is mispredicted about half the time.
- After removing the saturation (`acc++`), gcc compiles it into branchless `and $1; cmp $1; adc $0,%rdi`.
- Go: `ANDL $1; XORL $1; MOVBLZX; LEAQ (DI)(BX*1)` — also branchless.

| Category | ms after removal | share of gap | typical line in the generated C | Go / ideal form |
|---|---|---|---|---|
| a numeric representation: saturating increment to 2^53 (`acc += (acc < 2^53)`), leaving gcc with a hard-to-predict jump | 105.7 | 182% (23 ms faster than Go) | `((double)(v_acc += (v_acc < 9007199254740992LL)));` | `acc++` → `LEAQ` |
| same spot keeps saturation, hand-written branchless | 106.0 | 181% | `v_acc += ((x & 1) ^ 1) & (v_acc < 2^53)` | |
| b subscript / c element / d exception / e call / f allocation / g string / h nullable | — | 0 (no arrays, calls, or allocations) | | |
| i remainder as unsigned (tsn proved non-negative) → switch to Go's signed remainder | 165.9 | −35% (signed is actually 9.6 ms slower) | `(uint64_t)(v_x * 48271LL) % (uint64_t)2147483647LL` | `(x * 48271) % 2147483647` |
| i drop -fno-strict-aliasing | 156.7 | ≈0 | | |
| remove everything (a + signed remainder) | 114.7 | 150% | | |
| ideal C (direct translation of main.go, signed remainder) | 119.2 | | | |

Conclusion: the entire gap for this benchmark comes from a (the saturating increment), expressed through a single machine-code choice — branch vs conditional move; it is not the arithmetic itself.
After removal, tsn's C is 18% faster than Go (gcc's unsigned remainder sequence is shorter than Go's signed sequence).
