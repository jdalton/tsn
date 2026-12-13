// Receiver contracts with a generic fallback (predict_rcon.rs): an object-literal method's `this` and a parameter given
// object literals get a clone that reads / writes their keys at fixed slots after one entry check; any other receiver
// (another shape, a key deleted, a getter, a frozen object, a primitive, keys added past the inline slots) runs the
// generic body with the same results.
"use strict";
function makeSchema(min: number) {
  return {
    kind: "schema",
    min,
    hits: 0,
    items: [1, 2, 3] as number[],
    "~run"(xs: number[]): number {
      let s = 0;
      for (let i = 0; i < xs.length; i++) {
        if (xs[i] >= this.min) {
          s += xs[i] * this.items.length;
          this.hits++;
        }
      }
      return s + this.hits;
    },
  };
}
const a = makeSchema(2);
const xs = [1, 2, 3, 4, 5, 6];
let t = 0;
for (let r = 0; r < 50; r++) t += a["~run"](xs);
console.log("lit this", t, a.hits);
// keys added later (past the literal's inline slots): still the same prefix
const b: any = makeSchema(3);
b["~standard"] = { v: 1 };
b.extra1 = 1;
b.extra2 = 2;
for (let r = 0; r < 20; r++) t += b["~run"](xs);
console.log("added keys", t, b.hits);
// a foreign `this`: another shape (generic body)
const other = { items: [9], min: 5, hits: 100 };
console.log("foreign", a["~run"].call(other, xs), other.hits);
// a getter where the slot was
const g: any = { kind: "g", get min() { return 4; }, hits: 0, items: [1] };
console.log("getter", a["~run"].call(g, xs), g.hits);
// a deleted key, then re-added at the end
const d: any = makeSchema(1);
delete d.min;
d.min = 5;
console.log("deleted", d["~run"](xs), d.hits);
// frozen: the writes throw in strict code, the generic body does what JS does
const fz = Object.freeze(makeSchema(6));
try {
  console.log("frozen", fz["~run"](xs));
} catch (e) {
  console.log("frozen throws", (e as Error).constructor.name, fz.hits);
}

// a parameter given literals of two shapes with a common prefix
interface Ctx {
  s: string;
  p: number;
  d: number;
}
function scan(ctx: Ctx): number {
  let n = 0;
  while (ctx.p < ctx.s.length) {
    if (ctx.s.charCodeAt(ctx.p) === 97) n++;
    ctx.p++;
    ctx.d--;
  }
  return n;
}
let total = 0;
for (let r = 0; r < 30; r++) {
  total += scan({ s: "banana" + r, p: 0, d: 10 });
  total += scan({ s: "abracadabra", p: r % 5, d: 0, extra: true } as Ctx);
}
console.log("param", total);
// a parameter object of another layout (keys in another order)
console.log("param other", scan({ p: 1, d: 0, s: "aaaa" }));
// an accessor on the parameter
let reads = 0;
const acc = { s: "aXa", get p() { reads++; return reads > 3 ? 9 : 0; }, set p(v: number) {}, d: 0 };
console.log("param accessor", scan(acc), reads);
// a parameter only literals reach (two shapes, common prefix s, p, d); one of them loses a key first (generic body)
function count(ctx: Ctx): number {
  let n = 0;
  while (ctx.p < ctx.s.length) {
    if (ctx.s.charCodeAt(ctx.p) === 98) n++;
    ctx.p++;
    ctx.d++;
  }
  return n + ctx.d;
}
let t2 = 0;
for (let r = 0; r < 30; r++) {
  t2 += count({ s: "bob" + r, p: 0, d: 1 });
  t2 += count({ s: "abba", p: r % 3, d: 2, more: 1 } as Ctx);
}
const lost: any = { s: "bbbb", p: 0, d: 3 };
delete lost.p;
lost.p = 1;
console.log("param2", t2, count(lost));
