export {};
// the iteration protocol for user iterables, generators, built-in @@iterator; free globals at run time
class Range {
  constructor(private lo: number, private hi: number) {}
  [Symbol.iterator]() {
    let i = this.lo; const hi = this.hi;
    return { next: () => (i < hi ? { value: i++, done: false } : { value: undefined, done: true }), return: () => { console.log("closed"); return { value: undefined, done: true }; } };
  }
}
for (const x of new Range(1, 4)) console.log("r", x);
console.log([...new Range(5, 8)], Array.from(new Range(0, 3)));
const [a, b] = new Range(10, 20);
console.log(a, b);
function* gen() { yield 1; yield 2; yield 3; }
for (const g of gen()) console.log("g", g);
console.log([...gen()]);
const m = new Map([["k", 1]]);
console.log([...m[Symbol.iterator]()], typeof [][Symbol.iterator], [1, 2][Symbol.iterator]().next());
const bad: any = { [Symbol.iterator]() { return { next() { throw new Error("next failed"); } }; } };
try { for (const _ of bad) console.log("never"); } catch (e: any) { console.log("caught", e.message); }
try { for (const _ of ({} as any)) console.log("never"); } catch (e: any) { console.log(e.constructor.name); }
console.log(typeof document, (globalThis as any).global === globalThis);
try { (undefinedThing as any)(); } catch (e: any) { console.log(e.constructor.name, e.message); }
console.log(encodeURIComponent("a b&c/é😀"), encodeURI("http://x.y/a b?q=1&r=é#h"), decodeURIComponent("a%20b%26%C3%A9%F0%9F%98%80"), decodeURI("%3B%2F%20x"));
console.log(escape("a b+éĀ"), unescape("%u0100%20x%zz"));
declare const undefinedThing: unknown;
declare const document: unknown;
// errors raised by the library are catchable
const tries: Array<() => unknown> = [
  () => decodeURIComponent("%E0%A4%A"), () => encodeURIComponent("\uD800"),
  () => 1n / 0n, () => 2n ** -1n, () => BigInt("1.5"), () => BigInt(1.5), () => (255).toString(1), () => (1).toFixed(101), () => "x".repeat(-1),
  () => ([1] as any).with(3, 0), () => Object.defineProperty(Object.defineProperty({}, "k", { value: 1 }), "k", { value: 2 }), () => Object.create(3 as any),
  () => Object.defineProperty({}, "k", 5 as any), () => ([] as number[]).reduceRight((a, b) => a + b), () => new Date(NaN).toISOString(),
];
for (const f of tries) { try { console.log("ok", f()); } catch (e: any) { console.log(e.constructor.name, e.message); } }
for (const src of ["{bad", "", "[1,]"]) { try { JSON.parse(src); } catch (e: any) { console.log(e.constructor.name); } }
const revived = JSON.parse('{"a":[1,2],"b":{"c":3}}', (k, v) => (typeof v === "number" ? v * 10 : v));
console.log(revived);
