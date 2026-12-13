// libbug_01: overload + generic implementation with default type parameters -> in the generated C, the thunk calls an f_xxx that was never generated, so gcc fails to compile.
// The cause has two layers: the generic call takes value_declaration() (which, when overloaded, is the signature without a function body),
// and when the type argument can't be inferred from the arguments, the type parameter's own default is not used. uuid's v1/v4/v6/v7 all have this shape.
function f(o: { a?: number }, buf?: undefined): string;
function f<T extends Uint8Array = Uint8Array>(o: { a?: number } | undefined, buf?: T): string | T {
  return buf ?? "x";
}
console.log(f({ a: 1 }));

// The path that uses the default (when the argument can't supply T)
function g(n: number): string;
function g(n: number, extra: string): string;
function g<T extends string = string>(n: number, extra?: T): string | T {
  return extra === undefined ? String(n) : extra;
}
console.log(g(7), g(8, "eight"));

// An optional parameter in the implementation is not visible in the overload signature (the counts don't match)
function h(a: number): number;
function h(a: number, b: number): number;
function h<T extends number = number>(a: number, b?: T): number {
  return b === undefined ? a : a + b;
}
console.log(h(1), h(1, 2));

// Generic + overload + an extra optional parameter in the implementation (the overload signature can't see it)
function pick<T extends string>(c: T): { t: T };
function pick<T>(c: T, n?: number): any {
  return { t: c, n: n ?? 0 };
}
const p = pick("on");
console.log(p.t);
