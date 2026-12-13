// Read-only parameters (src/predict.rs ro_params): an object literal passed to a function that only reads its keys is
// not taken as escaped — unless the literal has accessors (a getter runs with it as `this` and may keep it), gains keys,
// or the reading function changes. Under TSN2_VERIFY an accessor on a literal the solve kept apart stops the program.
let kept: any[] = [];
export function width(o: { w: number; h: number }) {
  return o.w * 2 + (o.h ? 1 : 0);
}
export function name(o: { first: string; last: string }) {
  return o.first + " " + o.last;
}
let acc = 0;
for (let i = 0; i < 1000; i++) {
  acc += width({ w: i, h: i & 1 });
}
console.log(acc);
// a getter that keeps its receiver
const g = { w: 3, get h() { kept.push(this); return 1; } };
console.log(width(g), kept.length, kept[0] === g);
// a literal that later gains a key through a setter-free assignment, then is read again
const p: any = { first: "Ada", last: "Lovelace" };
console.log(name(p));
p.extra = 1;
console.log(name(p), Object.keys(p).join(","));
// defineProperty makes a key an accessor after the call
const q: any = { w: 5, h: 0 };
console.log(width(q));
Object.defineProperty(q, "h", { get() { kept.push(this); return 2; } });
console.log(width(q), kept.length, kept[1] === q);
// passed on to a function that keeps it (not read-only): escapes normally
function keep(o: any) { kept.push(o); return o.w; }
const r = { w: 7, h: 1 };
console.log(width(r), keep(r), kept[2] === r);
r.w = 8;
console.log(kept[2].w);
