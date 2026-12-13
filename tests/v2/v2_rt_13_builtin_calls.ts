export {};
// Math calls, map / filter, instanceof and typeof where the program changes what they go through
function f(x: number): string {
  return [Math.floor(x), Math.ceil(x), Math.round(x), Math.abs(x)].map((v) => (Object.is(v, -0) ? "-0" : String(v))).join(" ");
}
for (const x of [1.5, -1.5, 0.2, -0.2, -0, 2.5, NaN, Infinity, 1e300, 4294967296.5, -2147483648.5]) console.log(f(x));
function mm(a: any, b: any): string {
  const x = Math.max(a, b), y = Math.min(a, b);
  return (Object.is(x, -0) ? "-0" : x) + " " + (Object.is(y, -0) ? "-0" : y);
}
for (const [a, b] of [[1, 2], [2, 1], [0, -0], [-0, 0], [NaN, 1], [1, NaN], ["3", 2], [null, -1], [undefined, 1], [true, 0.5], [-Infinity, Infinity]]) console.log(mm(a, b));
// methods of the same names on other objects
const own = { floor(x: number): string { return "f" + x + this.tag; }, max(a: number, b: number): string { return "m" + (a + b) + this.tag; }, tag: "!" };
const objs: any[] = [own, Math, own];
for (const o of objs) console.log(o.floor(2.7), o.max(3, 4));
const none: any = {};
try { none.floor(1); } catch (e) { console.log((e as Error).message); }
// replaced
const savedFloor = Math.floor, savedMax = Math.max;
const fl = (x: number): number => Math.floor(x), mx = (a: number, b: number): number => Math.max(a, b);
console.log(fl(1.5), mx(1, 2));
Math.floor = (x: number): number => x * 100;
(Math as any).max = function (this: unknown, a: number, b: number): string { return (this === Math) + ":" + a + b; };
console.log(fl(1.5), mx(1, 2));
Math.floor = savedFloor;
Math.max = savedMax;
console.log(fl(1.5), mx(1, 2));
// radix and remainder
for (const x of [0, 255, -255, 4294967296, 2 ** 53 - 1, 2 ** 53, 0.5, -10.25, 1e21]) console.log(x.toString(2), x.toString(16), x.toString(36));
const rem = (a: number, b: number): string => { const r = a % b; return Object.is(r, -0) ? "-0" : String(r); };
console.log(rem(7, 3), rem(-7, 3), rem(7, -3), rem(-0, 3), rem(4294967295, 4294967296), rem(4294967296, 4294967295), rem(2 ** 53, 3), rem(5.5, 2), rem(5, 0), rem(5, Infinity));
// species
class A2 extends Array<number> {}
const a2 = A2.from([1, 2, 3]) as A2;
console.log(a2.map((x) => x * 2) instanceof A2, a2.filter((x) => x > 1).constructor.name, [1, 2].map((x) => x + 1) instanceof A2);
const plain = [1, 2, 3];
(plain as any).constructor = { [Symbol.species]: A2 };
console.log(plain.map((x) => x) instanceof A2);
const desc = Object.getOwnPropertyDescriptor(Array, Symbol.species)!;
Object.defineProperty(Array, Symbol.species, { get() { return A2; }, configurable: true });
console.log([4, 5].map((x) => x) instanceof A2, [4, 5].filter(() => true) instanceof A2);
Object.defineProperty(Array, Symbol.species, desc);
console.log([4, 5].map((x) => x) instanceof A2, [1, , 3].map((x) => x).length);
// instanceof / new after the prototype changes
function Old(this: any): void { this.x = 1; }
const o1 = new (Old as any)();
const p0: any = Old.prototype;
Old.prototype = { y: 2 };
const o2 = new (Old as any)();
console.log(o1 instanceof Old, o2 instanceof Old, o2.y, o1.y);
Old.prototype = p0;
console.log(o1 instanceof Old, o2 instanceof Old);
class Even { static [Symbol.hasInstance](n: unknown): boolean { return typeof n === "number" && n % 2 === 0; } }
console.log((2 as any) instanceof Even, (3 as any) instanceof Even);
const ty = (v: unknown): string => typeof v;
console.log([1, "s", 1n, undefined, null, true, Symbol.iterator, {}, [], f, class {}, new Proxy(f, {}), new Proxy({}, {}), /x/, new Map()].map(ty).join());
