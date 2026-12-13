// Sites that see 5 to 12 receiver classes in turn (the site cache's second row of entries, REPORT-v2mega round 3): reads of
// own keys at different places, inherited methods, absent keys, getters, strings and numbers among the receivers, and
// prototypes that change while the sites are warm (an entry that moved to the second row must not serve a stale answer).
class A { k = "A"; run() { return "a" + this.k; } }
class B extends A { b = 1; run() { return "b" + this.k; } }
class C extends B { c = 2; }
const mk = (i: number): any => {
  const o: any = {};
  for (let j = 0; j < i; j++) o["p" + j] = j;
  o.k = "o" + i;
  o.run = function () { return "r" + this.k; };
  return o;
};
const recv: any[] = [mk(0), mk(1), mk(2), mk(3), mk(4), mk(5), mk(6), new A(), new B(), new C(), Object.create({ k: "proto", run() { return "pr"; } }), { get k() { return "getter"; }, run: () => "arrow" }];
function readK(o: any) { return o.k; }
function readP3(o: any) { return o.p3; }
function call(o: any) { return o.run(); }
function len(o: any) { return o.length; }
for (const n of [5, 6, 7, 8, 9, 12]) {
  let s = "", u = 0;
  for (let r = 0; r < 40; r++) for (let i = 0; i < n; i++) { const o = recv[(i * 5 + r) % n]; if (r < 2) s += readK(o) + call(o) + ","; u += readP3(o) ?? -1; }
  console.log(n, s, u);
}
// runs of one class after many
let t = "";
for (let i = 0; i < 12; i++) for (let j = 0; j < 20; j++) t = call(recv[i]) + readK(recv[(i + 1) % 12]);
console.log(t);
// strings, numbers and arrays through the same sites
const mixed: any[] = ["str", 12, [1, 2, 3], ...recv.slice(0, 7), "x", new String("boxed")];
let l = "";
for (let r = 0; r < 30; r++) for (const o of mixed) { const x = len(o); if (r === 29) l += x + ","; }
console.log(l);
// the prototypes change while every site is warm
(A.prototype as any).run = function () { return "A2" + this.k; };
console.log(recv.map(call).join(","));
(B.prototype as any).p3 = "onB";
console.log(recv.map(readP3).join(","));
delete (B.prototype as any).run;
console.log(recv.map(call).join(","));
Object.defineProperty(A.prototype, "p3", { get() { return "getA"; }, configurable: true });
console.log(recv.map(readP3).join(","));
Object.setPrototypeOf(recv[10], { k: "newproto", run() { return "np"; } });
for (let r = 0; r < 3; r++) console.log(recv.map(readK).join(","), recv.map(call).join(","));
// an own key added to an object whose class sits in the second row
for (let i = 0; i < 7; i++) recv[i].p3 = "own" + i;
console.log(recv.map(readP3).join(","));
// a method call whose receiver has no such method, after the site saw many classes
try { call({ k: 1 }); } catch (e) { console.log((e as Error).constructor.name); }
