export {};
const o: { a?: number; b: number; c: string | null; d: number } = { b: 0, c: null, d: 5 };
let calls = 0;
const val = (v: number) => { calls++; return v; };
o.a ??= val(1);
o.a ??= val(2);
o.b ||= val(3);
o.d &&= val(4);
o.c ??= "set";
let x: number | undefined;
x ??= 10;
let f: (() => number) | undefined;
f ??= () => 1;
console.log(o, x, calls, f.name);
function over(a: string): string;
function over(a: number, b: number): number;
function over(a: any, b?: any): any { return b === undefined ? `s:${a}` : a + b; }
console.log(over("q"), over(1, 2));
class K {
  ["comp" + "uted"]() { return "c"; }
  static ["s1"] = 5;
  [2] = "two";
}
console.log((new K() as any).computed(), (K as any).s1, Object3(K.prototype), new K());
function Object3(p: any) { return p.computed.name; }
interface Cb { a(): number; f?(): boolean }
class X1 implements Cb { k = 10; a() { return 1; } f() { return this.k > 5; } }
const t1 = (c: Cb) => c.a() + ":" + (c.f?.() ?? "none") + ":" + (c["f"]?.() ?? "-");
console.log(t1(new X1()), t1({ a: () => 3 }));
const KEY = "dyn";
const KS = "dynS";
const KN = 3;
class F1 { [KEY] = 1; static [KS] = 2; [KN] = KEY; }
console.log(new F1(), new F1(), F1.dynS);
class SB { x = 1; set y(v: number) { console.log("SB set y", v); } m(): unknown { return 0; } }
class SD extends SB {
  set y(v: number) { console.log("SD set y", v); }
  go() { super.y = 5; super.m = () => 7; super["m"] = () => 9; const ks: string[] = []; for (const k in this) ks.push(k); return [this.x, this.m(), ks]; }
}
console.log(new SD().go());
const ko: any = { a: 1, 3: 2 };
ko[1] = 5;
console.log(ko);
for (const k in ko) console.log(k);
// tagged templates: one template object per site, raw strings, member tags keep this
function tag(s: TemplateStringsArray, ...v: unknown[]) { return [s, s.raw, v, s.length]; }
console.log(tag`a${1}b\n${"x"}c`, tag`plain\t`);
const sites: TemplateStringsArray[] = [];
const keep = (s: TemplateStringsArray) => { sites.push(s); return s[0]; };
for (let i = 0; i < 2; i++) keep`same`;
keep`same`;
const seen: string[] = [];
for (const k in sites[0]) seen.push(k);
console.log(sites[0] === sites[1], sites[0] === sites[2], seen);
const fmt = { pre: "<", t(s: TemplateStringsArray, x: number) { return this.pre + s[0] + x + s[1]; } };
console.log(fmt.t`v=${42}!`);
