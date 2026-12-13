// tsnhint source=fnv128:f1b0dd9d5787e65d304f2ed4f07258ce
// Wrong hints on purpose: each must be rejected by the compiler or only make the program slower; the output stays Node's.
declare module "lib.ts" {
  function scale(x: boolean, k): void;                 // never a boolean: the guard always fails, the original body runs
  function area(p: { w: string; h: "x" | 1 }): void;   // wrong field types: guard fails, or the clone does not type check
  class Acc {
    add(v: "abc"): void;                               // a literal that occurs once
    nothere(v: number): void;                          // no such method
  }
  function label(v: number | null): void;              // the clone has a type error (toUpperCase on number): dropped
  function twice(t: string): void;                     // wrong parameter name: dropped
  function fib(n: { a: number }): void;                // an object shape for a non-destructured parameter: dropped
  function sum(xs: number): void;                      // cannot be tested at the entry as declared (number[] → number): clone type error
  namespace sum {
    let s: string;                                     // the local holds numbers: type error, dropped
  }
  namespace fib {
    let n: number;                                     // not a local (a parameter): dropped
  }
}
declare module "lib.ts" {
  function addAll(a: string, b: boolean): void;                       // applies; its guard fails on every call in main.ts
  function joinParts(p: { x: number; y: "b"; sep: string }): void;   // applies; its guard fails on every call (no x number with y "b")
}
declare module "missing.ts" {
  function f(x: number): void;
}
