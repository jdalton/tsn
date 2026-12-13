export {};
// Iterating generators without their result objects: everything that could tell the difference.
const log: string[] = [];
function* g(n: number): Generator<number, string, any> { try { for (let i = 0; i < n; i++) { const x = yield i; if (x !== undefined) log.push("sent " + String(x)); } return "ret"; } finally { log.push("fin" + n); } }
for (let r = 0; r < 2; r++) for (const x of g(3)) log.push("v" + x);
for (const x of g(5)) { if (x === 2) break; log.push("b" + x); }
try { for (const x of g(5)) { if (x === 1) throw new Error("body"); } } catch (e) { log.push((e as Error).message); }
const [p, , q] = g(9); log.push(p + "," + q); const [...all] = g(4); log.push(all.join()); log.push([...g(3), ...g(2)].join(), Array.from(g(3), (x) => x * 2).join(), String(Math.max(...g(6))));
function* outer(): Generator<any> { const r = yield* g(2); yield r; yield* [1, 2]; yield* outer2(); }
function* outer2(): Generator<any> { yield "o2"; }
log.push([...outer()].join());
log.push([...new Set([...g(3), ...g(2)])].join());
// partly run already
const it = g(5); it.next(); it.next(); log.push([...it].join(), [...it].join(), JSON.stringify(it.next()));
// throws inside
function* bad(): Generator<number> { yield 1; throw new TypeError("inside"); }
for (let r = 0; r < 2; r++) { try { for (const x of bad()) log.push("bad" + x); } catch (e) { log.push((e as Error).message); } }
// running already
let self: any; function* rec(): Generator<number> { yield 1; for (const x of self) log.push("never" + x); }
self = rec(); try { for (const x of self) log.push("rec" + x); } catch (e) { log.push((e as Error).name + ":" + (e as Error).message); } log.push(JSON.stringify(self.next()));
// its own next, a changed next, an iterator that is not a generator with a generator's next
const own: any = g(3); let calls = 0; own.next = function (v: any) { calls++; return calls > 4 ? { done: true, value: 0 } : { done: false, value: "own" + calls }; };
log.push([...own].join());
let GP: any = g(0); while (!Object.prototype.hasOwnProperty.call(GP, "next")) GP = Object.getPrototypeOf(GP); const real = GP.next;
const fake: any = { [Symbol.iterator]() { return { next: real }; } }; try { for (const x of fake) log.push("fake" + x); } catch (e) { log.push((e as Error).name); }
GP.next = function (this: any, ...a: any[]) { const r = real.apply(this, a); return r.done ? r : { done: false, value: "patched" + r.value }; };
log.push([...g(3)].join()); for (const x of g(2)) log.push("p" + x);
GP.next = real; log.push([...g(2)].join());
// next changed in the middle of a loop: the iterator record keeps the first one
let k = 0; for (const x of g(3)) { if (k++ === 0) GP.next = () => ({ done: true, value: undefined }); log.push("mid" + x); } GP.next = real;
function* lots(): Generator<any> { for (let i = 0; i < 1500; i++) yield { i, s: "x" + (i % 7) }; } let sum = 0; for (const o of lots()) sum += o.i + o.s.length; log.push(String(sum));
console.log(log.join("\n"));
