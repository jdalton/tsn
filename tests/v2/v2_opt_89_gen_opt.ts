// Generator and async function bodies take the solve's predictions (opt genopt): unboxed numbers, integer loops, typed
// arrays of doubles, known shapes, fixed instance slots and direct calls live across yield / await (saved in the frame's
// typed slots); object literals are never scalar-replaced there (their fields would be C locals a suspension loses).
export {};
const out: string[] = [];
const L = (s: string) => { out.push(s); };

class Vec {
  x: number;
  y: number;
  constructor(x: number, y: number) { this.x = x; this.y = y; }
  len2(): number { return this.x * this.x + this.y * this.y; }
  add(o: Vec): Vec { return new Vec(this.x + o.x, this.y + o.y); }
}
class Acc {
  total = 0;
  count = 0;
  name: string;
  constructor(name: string) { this.name = name; }
  push(v: number): void { this.total += v; this.count++; }
  mean(): number { return this.count ? this.total / this.count : 0; }
  *each(n: number): Generator<number, string, number | undefined> {
    for (let i = 0; i < n; i++) {
      const got = yield this.total + i;
      if (got !== undefined) this.push(got);
    }
    return this.name + ":" + this.count;
  }
  async sum(xs: number[]): Promise<number> {
    let s = 0;
    for (let i = 0; i < xs.length; i++) {
      s += xs[i];
      if (i % 3 === 0) await null;
      this.push(xs[i]);
    }
    return s + this.mean();
  }
}

// numbers, integers, booleans and a literal's fields across yields
function* nums(n: number): Generator<number> {
  let a = 0, b = 1, f = 0.5, odd = false;
  for (let i = 0; i < n; i++) {
    const o = { i, f, odd };            // would be scalar-replaced in an ordinary function
    yield o.i * 2 + (o.odd ? 1 : 0);
    const t = a + b; a = b; b = t;
    f = f * 1.5 + o.f;
    odd = !odd;
    yield a + (o.odd ? 0.25 : 0.75) + o.f;
  }
  return a + f;
}
function* vecs(n: number): Generator<Vec, number> {
  let v = new Vec(1, 2), s = 0;
  const d = new Vec(0.5, -1);
  for (let i = 0; i < n; i++) {
    s += v.len2();
    yield v;
    v = v.add(d);
  }
  return s;
}
// an array of doubles and a typed array filled and read across yields
function* arrs(n: number): Generator<number, string> {
  const xs: number[] = [];
  const ta = new Float64Array(n), ia = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    xs.push(i / 4);
    ta[i] = xs[i] * 3; ia[i] = i * i - 7;
    yield xs[i] + ta[i] + ia[i];
  }
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i] * ta[i] - ia[i];
  return s + ":" + xs.length;
}
// try / finally and return() / throw() in the middle of a typed loop
function* guarded(n: number): Generator<number, number, number> {
  let i = 0, s = 0;
  try {
    for (; i < n; i++) {
      try {
        s += yield i * 1.5;
      } catch (e) {
        L("caught " + (e as Error).message + " at " + i);
        s -= 100;
      }
    }
  } finally {
    L("finally " + i + " " + s);
  }
  return s;
}
function* inner(k: number): Generator<number, number> { let t = 0; for (let i = 0; i < k; i++) { t += i; yield k * 10 + i; } return t; }
function* outer(): Generator<number, number> { let s = 0; for (let k = 1; k < 4; k++) s += yield* inner(k); return s; }

async function* ticks(n: number): AsyncGenerator<{ i: number; sq: number }> {
  for (let i = 0; i < n; i++) { const o = { i, sq: i * i }; await null; yield o; await Promise.resolve(o.sq); }
}
async function walk(acc: Acc, vs: Vec[]): Promise<string> {
  let best = -1, at = -1;
  for (let i = 0; i < vs.length; i++) {
    const l = vs[i].len2();
    if (l > best) { best = l; at = i; }
    await (i & 1 ? null : Promise.resolve(i));
    acc.push(l);
  }
  let s = 0;
  for await (const t of ticks(5)) s += t.i + t.sq;
  const fns: (() => number)[] = [];
  for (let i = 0; i < 3; i++) { await null; fns.push(() => i * best); }
  return at + " " + best + " " + s + " " + fns.map((f) => f()).join() + " " + acc.mean();
}
async function fail(n: number): Promise<number> {
  let s = 0;
  for (let i = 0; i < n; i++) {
    try {
      await null;
      if (i === 2) throw new RangeError("two");
      s += i;
    } catch (e) {
      s += (e as Error).message.length * 0.5;
    } finally {
      s += 0.25;
    }
  }
  return s;
}
// a double that was boxed before a suspension and is compared / added with a value of unknown type after it
const sink: unknown[] = [];
async function cross(a: number, o: any): Promise<string> {
  const d = a * 1.5;
  sink.push(d);
  let m: any = d;
  if (a > 100) m = "s";
  await null;
  const lt = d < o.y, lt2 = m < o.y;
  await null;
  return lt + " " + lt2 + " " + (m + o.y) + " " + (o.y + d);
}
function* crossg(a: number, o: any): Generator<number, string> {
  const d = a * 1.5 + 0.25;
  sink.push(d);
  yield 1;
  const r = d < o.y;
  yield 2;
  return r + " " + (d + o.y) + " " + (d === o.y);
}
async function main() {
  const r: number[] = [];
  const g = nums(6);
  for (let x = g.next(); ; x = g.next()) { r.push(x.value); if (x.done) break; }
  L("nums " + r.join(" "));
  let vs: Vec[] = []; const gv = vecs(5);
  for (;;) { const x = gv.next(); if (x.done) { L("vecs " + x.value + " " + vs.map((v) => v.x + "," + v.y).join(" ")); break; } vs.push(x.value); }
  const ga = arrs(7); let as = "";
  for (;;) { const x = ga.next(); if (x.done) { L("arrs " + as + "| " + x.value); break; } as += x.value + " "; }
  const gg = guarded(6);
  L("g " + gg.next().value + " " + gg.next(2).value + " " + gg.throw(new Error("boom")).value + " " + gg.next(0.5).value + " " + JSON.stringify(gg.return(42)) + " " + JSON.stringify(gg.next(1)));
  const go = outer(); let os = "";
  for (;;) { const x = go.next(); os += x.value + (x.done ? "!" : " "); if (x.done) break; }
  L("outer " + os);
  const acc = new Acc("acc"); const ge = acc.each(5);
  let e = ge.next(); let es = "";
  while (!e.done) { es += e.value + " "; e = ge.next(e.value % 2 ? e.value + 0.5 : undefined); }
  L("each " + es + e.value + " " + acc.total);
  L("sum " + (await acc.sum([1, 2.5, 3, 4, 5.5, 6, 7])) + " " + acc.count);
  L("walk " + (await walk(new Acc("w"), vs)));
  L("fail " + (await fail(5)));
  L("cross " + (await cross(3, { y: 100 })) + " | " + (await cross(3, { y: "4" })) + " | " + (await cross(200, { y: "t" })));
  const cg = crossg(2, { y: 3.25 }); cg.next(); cg.next(); const cg2 = crossg(2, { y: "x" }); cg2.next(); cg2.next();
  L("crossg " + cg.next().value + " | " + cg2.next().value + " " + sink.length);
  // many frames alive at once
  const ps: Promise<number>[] = [];
  for (let k = 0; k < 40; k++) ps.push(new Acc("p" + k).sum([k, k / 2, k * 3, 1]));
  L("many " + (await Promise.all(ps)).reduce((a, b) => a + b, 0));
  console.log(out.join("\n"));
}
main();
