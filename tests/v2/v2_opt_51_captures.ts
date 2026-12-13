export {};
// What an inner function captures: names without a binding at run time (a const enum, an overload signature, a `declare`,
// a namespace of types) are no captured variables.
declare const NaN: number;
declare function parseFloat(s: string): number;
function outer(t: string): () => string {
  function inner(): string {
    return t.charCodeAt(0) === Code.a ? "a" : over(1) + String(parseFloat("2.5")) + String(NaN);
  }
  return () => inner() + Late.name;
}
function over(x: number): string;
function over(x: string): string;
function over(x: number | string): string {
  const f = (): string => (typeof x === "number" ? "n" + over("q") : "s" + x);
  return f();
}
const enum Code {
  a = 97,
  b,
}
// const enums and overloads inside functions, blocks and namespaces
function nested(k: number): string {
  const enum Local {
    x = 1,
    y = "why",
  }
  function ov(a: number): string;
  function ov(a: string): string;
  function ov(a: number | string): string {
    const g = (): string => (a === Local.x ? ov(Local.y) : "ov:" + a + k);
    return g();
  }
  const h = (): (() => string) => () => ov(Local.x) + Local.y;
  return h()();
}
namespace Late {
  export type T = number;
  export interface I {
    x: T;
  }
}
namespace Late {
  export const name = "late";
  const enum Hidden {
    z = 26,
  }
  export function zed(): () => number {
    return () => Hidden.z + twice()();
  }
  function twice(): () => Late.T {
    return () => [1].map((v) => v + Hidden.z)[0] * 2;
  }
}
{
  const enum InBlock {
    v = 7,
  }
  const p = (): (() => number) => () => InBlock.v;
  console.log(p()());
}
class K {
  f = (): string => [Code.b].map((c) => String.fromCharCode(c)).join("");
  static s = (): string => [Code.a].map((c) => over(c)).join("");
}
console.log(outer("a")(), outer("z")(), nested(5), Late.zed()(), new K().f(), K.s());
const top = [1, 2].map((v) => [v].map((w) => w + Code.a).join()).join();
console.log(top);
