// `a.map(cb);` with the result not read, the callback small enough for the guarded copy (src/inline.rs Guard::MapUnused,
// REPORT-v2mega round 3): the copy is the lib's forEach when the method is the lib's map and the receiver is a plain array
// for ArraySpeciesCreate; anything else is the call as written (a species constructor runs, a replaced map is called).
const any = (x: unknown): any => x;
const log: string[] = [];
function run(a: any, tag: string) { a.map((x: any, i: number) => { log.push(tag + i + "=" + x); }); }
function runThis(a: any, t: any) { a.map(function (this: any, x: any) { this.n += x; }, t); }
function runThrow(a: any) { try { a.map((x: any) => { if (x === 2) throw new Error("at " + x); log.push("ok" + x); }); } catch (e) { log.push((e as Error).message); } }
function runGrow(a: any) { a.map((x: any) => { if (a.length < 6) a.push(x * 10); log.push("g" + x); }); }
const flush = (t: string) => { console.log(t, log.join(" ")); log.length = 0; };
// mitt's pattern: a copy of the handlers, each called, the result dropped
type H = (e: number) => void;
const all = new Map<string, H[]>();
let sum = 0;
all.set("a", [(e) => { sum += e; }, (e) => { sum += 2 * e; }, (e) => { sum -= e; }]);
function emit(t: string, e: number) { const hs = all.get(t); if (hs) hs.slice().map((h) => { h(e); }); }
for (let i = 0; i < 1000; i++) emit("a", i);
console.log("emit", sum);
for (let r = 0; r < 3; r++) { run([1, 2, 3], "p"); if (r < 2) log.length = 0; }
flush("plain");
run([, 1, , 2], "h"); flush("holes");
run("ab".split(""), "s"); flush("split");
const t = { n: 0 }; runThis([1, 2, 3], t); runThis([4], t); console.log("this", t.n);
runThrow([1, 2, 3]); flush("throw");
runGrow([1, 2, 3]); flush("grow");
// receivers that are not plain: the species constructor is called with the length, as map does
class Sub extends Array<number> { constructor(n: number) { super(n); log.push("Sub(" + n + ")"); } }
const s = any(new Sub(0)); log.length = 0; s.push(7, 8);
run(s, "S"); flush("sub");
const own: any = [1, 2];
own.constructor = { [Symbol.species]: function (n: number) { log.push("species(" + n + ")"); return {}; } };
run(own, "o"); flush("own");
const AP: any = Array.prototype, ctor = AP.constructor;
AP.constructor = { [Symbol.species]: function (n: number) { log.push("proto species(" + n + ")"); return {}; } };
run([5, 6], "c"); flush("proto ctor");
AP.constructor = ctor;
run([5, 6], "c"); flush("restored");
// array-likes and other objects through the same site
run({ length: 2, 0: "x", 1: "y", map: Array.prototype.map }, "L"); flush("like");
run({ map(f: any) { f("own map", 0); return 1; } }, "m"); flush("object");
// map replaced: the site calls what is there
const map0 = AP.map;
AP.map = function (this: any, f: any) { log.push("replaced"); return map0.call(this, f); };
run([9], "r"); flush("replaced");
AP.map = map0;
run([9], "r"); flush("back");
// the result is read: still an array
function used(a: any) { const r = a.map((x: any) => x + 1); return r.length + ":" + r.join(","); }
console.log(used([1, 2, 3]), used(s));
