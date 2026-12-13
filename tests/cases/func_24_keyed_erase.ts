// Erasure of keyof E / E[K] in a generic context: the definition site and call site must compute the same representation (otherwise the bit pattern passed over won't match).
type Ev = Record<string | symbol, unknown>;
type Foo = { a: number; b: string };
function h<E extends Ev>(e: E, x: keyof E): string {
	return String(x);
}
function g<E extends Ev, K extends keyof E>(e: E, k: K, f: (x: E[K]) => void): void {
	f(e[k]);
}
const foo: Foo = { a: 1, b: "s" };
console.log(h(foo, "a"));
g(foo, "a", (x) => console.log("x", x));
g(foo, "b", (x) => console.log("y", x));
const opt = (f?: (n: number) => void): void => {
	if (f) f(1);
};
opt((n) => console.log("opt", n));
opt();
