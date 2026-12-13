// tsn2_linkage.h — linkage of the runtime's functions and state (docs/design-v2-ir.md §9.2).
// The runtime is headers. A program is either
//   - one C file (default): everything `static`, as before;
//   - several translation units (-DTSN2_MULTI): the program's units see inline definitions of the runtime functions
//     (C99 `inline` with noinline / noclone: no code emitted in the unit, every call goes to the runtime unit's copy) and `extern` declarations of its state; exactly one unit,
//     rt/tsn2_rt.c (-DTSN2_MULTI -DTSN2_RT_IMPL), emits every function once (`extern inline`), defines the state
//     and runs the registrations (constructors).
// File-scope declarations in rt use these macros (tools/v2-rt-linkage.py rewrites `static` ones; v2-try checks):
//   TSN2_FN   a function (hot tiny helpers stay `static inline`: one copy per unit is what we want)
//   TSN2_HOT  a runtime function a program unit may still inline (the short list, justified by tools/v2-bench.sh:
//             REPORT-v2pi §21); every other TSN2_FN is called in the runtime unit's one copy
//   TSN2_FNS  a function with function-local `static` state: never inlined into a program unit (one copy of the state)
//   TSN2_VAR  mutable state; its initializer goes in TSN2_I(= ...) (dropped from the extern declarations)
// Immutable tables stay `static const` (a copy per unit that uses them).
#ifndef TSN2_LINKAGE_H
#define TSN2_LINKAGE_H
// The runtime's own heat (tools/ago-rtheat.py --apply, docs/ago-v2.md "Runtime heat"): TSN2_RCOLD on the runtime functions no
// program of the training corpus entered (gcc: size-optimized, .text.unlikely, calls to them predicted not taken), TSN2_RHOT on
// the ones that take a large share of some program's runtime calls. -DTSN2_NO_RTHEAT: neither.
#ifdef TSN2_NO_RTHEAT
#define TSN2_RCOLD
#define TSN2_RHOT
#else
#define TSN2_RCOLD __attribute__((cold))
#define TSN2_RHOT __attribute__((hot))
#endif
#if defined(TSN2_MULTI) && defined(TSN2_RT_IMPL)
#define TSN2_FN extern inline
#define TSN2_HOT extern inline
#define TSN2_FNS extern inline
#define TSN2_VAR
#define TSN2_I(...) __VA_ARGS__
#define TSN2_RT_UNIT 1
#elif defined(TSN2_MULTI)
// (never inlined nor cloned into a program unit: one copy of the runtime, in the runtime unit — REPORT-v2pi §20/§21;
// the hot tiny helpers that should be inlined are `static inline`)
#ifdef TSN2_MULTI_INLINE   // (one program unit + the prebuilt runtime unit: the program may inline the runtime as in one file)
#define TSN2_FN inline
#else
#define TSN2_FN __attribute__((noinline, noclone)) inline
#endif
#define TSN2_HOT inline
#define TSN2_FNS __attribute__((noinline, noclone)) inline
#define TSN2_VAR extern
#define TSN2_I(...)
#define TSN2_RT_UNIT 0
#else
#define TSN2_FN static
#define TSN2_HOT static
#define TSN2_FNS static
#define TSN2_VAR static
#define TSN2_I(...) __VA_ARGS__
#define TSN2_RT_UNIT 1
#endif
#ifdef __APPLE__
#define TSN2_WEAK_REF __attribute__((weak_import))
#define TSN2_SEC_BOUNDS(ty, name) \
  extern ty __start_##name[] __asm__("section$start$__DATA$" #name); \
  extern ty __stop_##name[] __asm__("section$end$__DATA$" #name)
#define TSN2_SEC_BOUNDS_AS(ty, a, b, sec) \
  extern ty a[] __asm__("section$start$__DATA$" #sec); \
  extern ty b[] __asm__("section$end$__DATA$" #sec)
#else
#define TSN2_WEAK_REF __attribute__((weak))
#define TSN2_SEC_BOUNDS(ty, name) \
  extern ty __start_##name[] __attribute__((weak)); \
  extern ty __stop_##name[] __attribute__((weak))
#define TSN2_SEC_BOUNDS_AS(ty, a, b, sec) \
  extern ty a[] __asm__("__start_" #sec) __attribute__((weak)); \
  extern ty b[] __asm__("__stop_" #sec) __attribute__((weak))
#endif
#endif
