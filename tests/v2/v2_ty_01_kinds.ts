export {};
// Primitive type facts (src/types.rs): every value has the type its declaration says, so every TSN_V2_TYPES mode prints what
// Node prints.
interface P { name: string; n: number; opt?: string; nested: { flag: boolean; list: number[] }; f(x: number): string }
class Base {
  id: number;
  late!: string;
  constructor(id: number) { this.id = id; this.init(); }
  init(): void { this.late = "late" + this.id; }
}
class Derived extends Base {
  extra: string = "x";
  override init(): void { this.late = "derived"; }
}
let counter = 0;
let label: string | null = null;
function bump(by: number, tag?: string): number { counter += by; if (tag) label = tag; return counter; }
function apply(f: (x: number, s: string) => number, xs: number[]): number { let t = 0; for (const x of xs) t += f(x, "s"); return t; }
const p: P = { name: "p", n: 1, nested: { flag: true, list: [1, 2, 3] }, f(x) { return this.name + x; } };
console.log(p.name, p.n, p.opt, p.nested.flag, p.nested.list[0], p.nested.list[9], p.f(2));
console.log(new Base(1).late, new Derived(2).late, new Derived(3).extra, new Derived(4).id);
console.log(bump(2), bump(3, "t"), label, counter);
console.log(apply((x, s) => x + s.length + counter, [1, 2, 3]));
const { name, n: m, opt = "dflt" } = p;
const [first, second = 7, third] = [1] as number[];
console.log(name, m, opt, first, second, third);
const parsed = JSON.parse('{"a":1,"b":["x"]}') as { a: number; b: string[] };
console.log(parsed.a + 1, parsed.b[0].length, parsed.b[0]!);
const dict: Record<string, number> = { a: 1 };
console.log(dict.a, dict.zz, dict["q"]);
let total = 0;
const add = (x: number) => { total += x; p.n += x; p.nested.list[0]++; };
add(1); add(2.5);
console.log(total, p.n, p.nested.list[0]);
function* gen(k: number): Generator<number> { for (let i = 0; i < k; i++) yield i * k; }
let g = 0; for (const x of gen(4)) g += x;
console.log(g);
async function later(s: string, big: bigint): Promise<string> { const v: string = await Promise.resolve(s); return v + big; }
later("w", 12n).then((s) => console.log(s));
try { throw new Error("e"); } catch (e) { console.log((e as Error).message); }
enum E { A, B } enum S { X = "x" }
function en(e: E, s: S): string { return E[e] + s; }
console.log(en(E.B, S.X));
