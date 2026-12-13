// Writes in the specialized copies of methods ("(hinted)" clones: one per receiver class a loop over an array of
// instances reaches) on instances frozen in their constructor or after it: each must throw as in Node (v2_opt_122).
export {};
class P {
  X: number;
  constructor(x: number) { this.X = x; Object.freeze(this); }
  set(v: number) { this.X = v; }
  get(): number { return this.X; }
}
class R {
  X: number;
  constructor(x: number) { this.X = x; }
  set(v: number) { this.X = v; }
}
const ps: P[] = [];
for (let i = 0; i < 3; i++) ps.push(new P(i));
for (const p of ps) {
  try { p.set(9); console.log('no throw ' + p.get()); } catch (e) { console.log((e as Error).message, p.get()); }
}
const rs: R[] = [];
for (let i = 0; i < 3; i++) { const r = new R(i); if (i === 1) Object.freeze(r); rs.push(r); }
for (const r of rs) {
  try { r.set(9); console.log('no throw ' + r.X); } catch (e) { console.log((e as Error).message, r.X); }
}
