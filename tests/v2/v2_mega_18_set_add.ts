// Store sites that add their key (the site cache's transition entry, REPORT-v2mega round 3): warm sites, then objects of
// the same class that must not take it (not extensible, frozen, sealed, a dictionary, a prototype of others, a setter or a
// read-only key put on the prototype chain afterwards), objects whose added key leaves the inline slots, number slots.
function mark(d: any, t: any) { d.typed = t; return d; }
function issue(d: any, x: any) { d.issues = [x]; return d; }
const out: string[] = [];
for (let i = 0; i < 50; i++) { const d = mark({ value: i }, i % 2 === 0); if (i % 7 === 0) issue(d, "e" + i); if (i > 45) out.push(JSON.stringify(d)); }
console.log(out.join(" "));
const ne: any = Object.preventExtensions({ value: 1 });
try { mark(ne, true); } catch {}
console.log("noext", ne.typed, Object.keys(ne).length);
const fr: any = Object.freeze({ value: 2 });
try { mark(fr, true); } catch {}
console.log("frozen", fr.typed, Object.keys(fr).length);
const se: any = Object.seal({ value: 3 });
try { mark(se, true); } catch {}
console.log("sealed", se.typed, Object.keys(se).length);
const di: any = { value: 4, x: 1 }; delete di.x; mark(di, "dict"); console.log(JSON.stringify(di));
const pr: any = { value: 5 }; const child = Object.create(pr); mark(pr, "proto"); console.log(child.typed, pr.typed);
// a setter on Object.prototype after the sites are warm
let seen = "";
Object.defineProperty(Object.prototype, "typed", { set(v) { seen += "[set " + v + "]"; }, get() { return "g"; }, configurable: true });
const a: any = mark({ value: 6 }, "via-setter");
console.log(seen, Object.keys(a).join(","), a.typed);
delete (Object.prototype as any).typed;
const b: any = mark({ value: 7 }, "own-again");
console.log(Object.keys(b).join(","), b.typed);
// read-only on the chain
Object.defineProperty(Object.prototype, "issues", { value: "ro", writable: false, configurable: true });
const r8: any = { value: 8 };
try { issue(r8, 1); } catch {}
console.log("ro", r8.issues, Object.keys(r8).join(","));
delete (Object.prototype as any).issues;
console.log(JSON.stringify(issue({ value: 9 }, 2)));
// many keys: the added key leaves the inline slots
function grow(o: any, n: number) { for (let j = 0; j < n; j++) o["k" + j] = j; o.last = n; return o; }
let s = 0;
for (let i = 0; i < 30; i++) { const o = grow({}, i % 9); s += o.last + Object.keys(o).length; }
console.log(s);
// numbers then other values into the same added slot
function addN(o: any, v: any) { o.n = v; return o; }
let t = "";
for (let i = 0; i < 20; i++) t += JSON.stringify(addN({ a: 1 }, i < 15 ? i * 0.5 : "s" + i)) + (i % 5 === 4 ? "\n" : "");
console.log(t);
// a class instance getting extra keys after its constructor
class P { x = 1; }
const ps: any[] = [];
for (let i = 0; i < 10; i++) { const p: any = new P(); p.y = i; p.z = -i; ps.push(p); }
console.log(ps.map((p) => p.x + p.y + p.z).join(","), JSON.stringify(ps[9]));
// one site that stores into objects that have the key and adds it to others, in turn
function setX(o: any, v: number) { o.x = v; return o; }
let mx = "";
for (let i = 0; i < 24; i++) { const o: any = i % 3 === 0 ? { x: 0, y: 1 } : i % 3 === 1 ? { y: 2 } : { y: 3, z: 4 }; setX(o, i); if (i >= 18) mx += JSON.stringify(o); }
console.log(mx);
