export {};
// enums: numeric (auto / explicit / computed constants), string, heterogeneous, non-constant initializers
enum Color { Red, Green = 5, Blue }
enum Dir { Up = "UP", Down = "DOWN" }
enum Mixed { A = 1, B = "b", C = A << 3 }
const base = () => 40;
enum Dyn { X = base(), Y = X + 2, Z = "z".length }
console.log(Color, Dir, Mixed, Dyn);
console.log(Color.Red, Color[5], Color[Color.Blue], Dir.Down, Mixed.C, Dyn.Y);
enum Color { Purple = 10 }
console.log(Color.Purple, Color[10]);
const enum Flags { None = 0, R = 1 << 0, W = 1 << 1, RW = R | W }
console.log(Flags.RW, Flags["W"]);
function useEarly() { return Late.Q; }
enum Late { P = 3, Q }
console.log(useEarly());

// namespaces: exported vars are properties, locals stay private, merging, nesting, dotted names
namespace Geo {
  const secret = 2;
  export const unit = "cm";
  export let count = 0;
  export function area(w: number, h: number) { count++; return w * h * secret; }
  export class Box { constructor(public w: number) {} size() { return area(this.w, this.w) + unit; } }
  export namespace Inner { export const depth = count + 1; }
  export enum Kind { Flat, Solid }
}
// (a bare `unit` here would be Geo.unit with tsc's emit; Node's type transform does not resolve it across merged
// declarations, so the test names it qualified)
namespace Geo {
  export const again = typeof Geo.unit;
}
namespace A.B.C { export const leaf = "leaf"; }
namespace Types { export interface I { x: number } export type T = string; }
console.log(Geo.area(2, 3), Geo.count, new Geo.Box(2).size(), Geo.count, Geo.Inner.depth, Geo.Kind.Solid, Geo.again);
const tv: Types.T = "t";
console.log(Geo, A.B.C.leaf, tv);
// a namespace merged into a function and a class
function greet(n: string) { return greet.prefix + n; }
namespace greet { export const prefix = "hi "; }
class Pt { static origin() { return new Pt(); } }
namespace Pt { export const dims = 2; }
console.log(greet("x"), Pt.dims, Pt.origin() instanceof Pt);
// instantiation expressions are erased
function id<T>(x: T) { return x; }
const idn = id<number>;
console.log(idn(7));
