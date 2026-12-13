// docs/bugs.md (w-ctext): out-of-order literals registered in the field-order side table must outlive the function's region.
function mk(i: number): { b: number; a: number } { const o = { b: i, a: i + 1 }; return o; }
function keysOf(i: number): string { const o = { b: i, a: i * 2 }; const ks = Object.keys(o); const junk = [i, i + 1, i + 2].map((x) => ({ a: x, b: x })); return ks.join(",") + junk.length; }
const kept: { b: number; a: number }[] = [];
for (let i = 0; i < 2000; i++) { const s = keysOf(i); if (i % 500 === 0) { kept.push(mk(i)); console.log(s); } }
for (const o of kept) { const ks: string[] = []; for (const k in o) ks.push(k); console.log(ks.join(","), o.a, o.b); }
