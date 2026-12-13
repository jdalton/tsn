export {};
// `o.m(args)`: JS gets the method, then evaluates the arguments, then calls what it got
const log: string[] = [];
function say(s: string): string { log.push(s); return s; }
function flush(what: string): void { console.log(what + ": " + log.join(" ")); log.length = 0; }

// an argument replaces the method
const q: any = { m: (x: any) => "old " + x };
console.log(q.m((q.m = (x: any) => "new " + x, 1)));
console.log(q.m(2));

// a getter for the method runs first
const g: any = { get m() { say("get"); return (...a: any[]) => { say("call " + a.length); return a.join("-"); }; } };
console.log(g.m(say("a"), say("b")));
flush("getter");
console.log(g["m" as string](say("a"), say("b")));
flush("computed");

// the getter changes what the arguments read
let mod = 1;
const gm: any = { get m() { mod++; return (x: number) => x; } };
console.log(gm.m(mod), gm.m(mod), mod);
function cells(): void {
  let c = 1;
  const p = { v: 1 };
  const o: any = { get m() { c += 10; p.v += 100; return (x: number, y: number) => x + y; } };
  console.log(o.m(c, p.v), c, p.v);
  console.log(o.m(c, 0), o.m(0, p.v));
  console.log(o["m" + ""](c, p.v));
}
cells();

// undefined.m(f()) throws before f runs; a missing method throws after
function attempt(f: () => unknown): void {
  try { console.log(f()); } catch (e) { console.log((e as Error).constructor.name + ": " + (e as Error).message); }
  flush("ran");
}
let un: any;
let nu: any = null;
attempt(() => un.m(say("arg")));
attempt(() => nu.m(say("arg")));
attempt(() => un[say("key")](say("arg")));
attempt(() => un.a.b(say("arg")));
attempt(() => un.f(1));
const empty: any = {};
attempt(() => empty.m(say("arg")));
attempt(() => empty.x.y(say("arg")));
attempt(() => empty[say("k")](say("arg")));
attempt(() => empty.m(un.x));

// an argument that throws: the getter has run
attempt(() => g.m((() => { throw new RangeError("in the argument"); })()));

// classes: a method replaced on the instance and on the prototype while the arguments run
class A {
  n = 1;
  m(x: number): string { return "A" + this.n + x; }
  other(x: number): string { return "other" + this.n + x; }
  run(): string { return this.m(this.swap()); }
  swap(): number { (this as any).m = this.other; return 5; }
}
const a = new A();
console.log(a.run(), a.run());
class B extends A { override m(x: number): string { return "B" + super.m(x); } }
const b = new B();
console.log(b.m((B.prototype.m = () => "patched", 3)), b.m(4));

// built-in methods of arrays and strings
const arr: any = [1, 2];
console.log(arr.push((arr.push = () => "own", 3)), arr.length, arr.push(9));
const names: string[] = [];
function add(s: string): number { return names.push(s + names.push("nested " + s)); }
console.log(add("x"), names.join(","));
console.log("abc".indexOf(String(say("c"))), "abcabc".slice(Number(say("1")), "abc".lastIndexOf("c")));
flush("strings");
console.log(Math.max(Math.min(3, +say("4")), Math.abs(-2)), Math.floor(Math.sqrt(+say("17"))));
flush("math");

// this is the receiver, evaluated once
let made = 0;
function mk(): any { made++; return { id: made, m(x: number) { return this.id * 100 + x; } }; }
console.log(mk().m(made * 10), mk()["m"](made), made);
const fns: ((x: number) => number)[] = [(x) => x + 1, (x) => x * 2];
let t = 0;
for (let i = 0; i < 6; i++) t += fns[i % 2]!(fns[(i + 1) % 2]!(i) + i);
console.log(t);
const fl: any = [function (this: any) { return this === fl; }];
console.log(fl[0](say("z")), fl[+"0"](fl.length));
flush("elems");

// suspended between the load and the call
async function later(): Promise<void> {
  const o: any = { m: (x: string) => "first " + x };
  const p = o.m(await Promise.resolve().then(() => { o.m = (x: string) => "second " + x; return "v"; }));
  console.log(p, o.m(await "w"));
  const list: number[] = [];
  for (const x of [1, 2, 3]) list.push(await Promise.resolve(x * 2));
  console.log(list.join());
  try { un.m(await Promise.resolve(say("awaited"))); } catch (e) { console.log((e as Error).message); }
  flush("async");
}
function* gen(): Generator<number, string, number> {
  const o: any = { m: (x: number) => "kept " + x };
  const r = o.m(yield 1);
  return r + o.m((o.m = (x: number) => "late " + x, yield 2));
}
const it = gen();
console.log(it.next().value, it.next(7).value, it.next(8).value);

// inside try / finally
function tf(o: any): string {
  try { return o.m(o.n, o.m(1)); } catch (e) { return "caught " + (e as Error).message; } finally { say("fin"); }
}
console.log(tf({ m: (...x: any[]) => x.join("+"), n: 4 }), tf(undefined), tf({ n: 1 }), tf({ m: (x: any) => x, get n() { throw new Error("n"); } }));
flush("try");

// proxies see the get first
const px: any = new Proxy({ m: (x: number) => x }, { get(t: any, k) { say("get " + String(k)); return t[k]; } });
console.log(px.m(px.x === undefined ? 1 : 2));
flush("proxy");
later();
