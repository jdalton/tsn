// The own keys of functions, classes and Errors (what bundlers' __copyProps walks), Reflect.ownKeys with symbols.
function f(a: number, b = 2): void {}
(f as any).x = 1;
(f as any)[3] = 1;
const arrow = (a: number) => a;
class A {
  static s = 1;
  static m(): void {}
  p = 1;
  q(): void {}
}
class B extends A {}
const anon = [class {}, function () {}, () => {}, f.bind(null)];
const o = { m() {}, async am() {}, get g() { return 1; } };
const show = (v: object) => console.log(Reflect.ownKeys(v), Object.getOwnPropertyNames(v));
show(f);
show(arrow);
show(A);
show(B);
for (const x of anon) show(x);
show(o.m);
show(o.am);
show(Object.getOwnPropertyDescriptor(o, "g")!.get!);
show(Math.max);

const e = new Error("x", { cause: 1 });
show(e);
(e as any).code = "E";
show(e);
show(new TypeError());
show(new AggregateError([], "m"));
class E2 extends Error {
  code = 1;
}
show(new E2("y"));

const s1 = Symbol("s1"), s2 = Symbol("s2");
const so: any = { [s1]: 1, b: 2, 1: 3, [s2]: 4 };
Object.defineProperty(so, "hidden", { value: 1 });
show(so);
show(new Proxy(so, {}));
show([1, 2]);

// __copyProps
const to: any = {};
for (const k of Object.getOwnPropertyNames(f)) if (!Object.prototype.hasOwnProperty.call(to, k)) Object.defineProperty(to, k, { get: () => (f as any)[k], enumerable: true });
console.log(Object.keys(to), to.length, to.x);
console.log(Object.keys(Object.getOwnPropertyDescriptors(A)), Object.getOwnPropertyDescriptors(e).cause);

// hasOwnProperty / Object.hasOwn of the same objects
const has = (v: any, ...ks: PropertyKey[]) => console.log(ks.map((k) => [Object.prototype.hasOwnProperty.call(v, k), Object.hasOwn(v, k)]).join(" "));
has(f, "length", "name", "prototype", "x", "call");
has(arrow, "name", "prototype");
has(A, "s", "m", "prototype", "q");
has(e, "stack", "message", "cause", "name");
has([1, , 3], 0, 1, 2, 3, "length");
has("ab", 0, 2, "length", "at");
has(new Proxy({ a: 1 }, {}), "a", "b");
has(so, s1, "hidden", "nope");
