// tsnhint source=fnv128:b24153b256d6741da47429db771e84f3
// Correct hints: the output stays Node's. scale / Acc.add / label / twice narrow a parameter that the body tests with typeof:
// the other branch becomes unreachable code over a `never` value, which tsn does not compile yet, so those are dropped
// (tsn ago report says so); area / fib / addAll / joinParts / the local of sum apply.
declare module "lib.ts" {
  function scale(x: number, k): void;
  function area(p: { w: number; h: number }): void;
  class Acc {
    add(v: number): void;
  }
  function label(v: string): void;
  function twice(s: string): void;
  function twice(s: number): void;
  function fib(n: number): void;
  function addAll(a: number, b: number): void;
  function joinParts(p: { x: string; y: string; sep: string }): void;
  namespace sum {
    let s: number;
  }
}
