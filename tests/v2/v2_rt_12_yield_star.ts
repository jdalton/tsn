export {};
// yield* over generators: values, return values, throw() / return() through several levels, replaced methods
function* leaf(n: number): Generator<number, string, string | undefined> {
  let got = "";
  try {
    for (let i = 0; i < n; i++) got += (yield i) ?? "-";
  } catch (e) {
    got += "!" + (e as Error).message;
    got += (yield 100) ?? "-";
  } finally {
    got += "f";
  }
  return got;
}
function* mid(n: number): Generator<number, string, string | undefined> {
  const a = yield* leaf(n);
  const b = yield* leaf(1);
  return a + "/" + b;
}
function* top(n: number): Generator<number, string, string | undefined> {
  return "<" + (yield* mid(n)) + ">" + (yield* mid(0));
}
function show(r: IteratorResult<unknown, unknown>): string { return JSON.stringify(r.value) + (r.done ? "." : ","); }
{
  const g = top(2);
  let o = "";
  for (let i = 0; i < 7; i++) o += show(g.next("abcdefg"[i]));
  console.log(o);
}
{
  const g = top(3);
  console.log(show(g.next()), show(g.next("x")), show(g.throw(new Error("boom"))), show(g.next("y")), show(g.next("z")), show(g.next()));
}
{
  const g = top(3);
  console.log(show(g.next()), show(g.return("stop")), show(g.next()));
  const h = top(3);
  console.log(show(h.return("early")), show(h.next()));
  const k = top(3);
  try { k.throw(new Error("first")); } catch (e) { console.log((e as Error).message); }
}
// recursion: the tree walk
interface T { l?: T; v: number; r?: T }
function* walk(t: T | undefined): Generator<number, number> {
  if (!t) return 0;
  const a = yield* walk(t.l);
  yield t.v;
  const b = yield* walk(t.r);
  return a + b + 1;
}
const tree: T = { l: { l: { v: 1 }, v: 2, r: { v: 3 } }, v: 4, r: { v: 5, r: { v: 6 } } };
console.log([...walk(tree)].join());
let last: IteratorResult<number, number>;
const w = walk(tree);
do last = w.next(); while (!last.done);
console.log(last.value);
// results of different steps are different objects
const p1 = walk(tree), r1 = p1.next(), r2 = p1.next();
console.log(r1 === r2, r1.value, r2.value);
// a generator with its own next
function* two(): Generator<number> { yield 1; yield 2; }
function* outer(g: Generator<number>): Generator<number> { yield* g; }
const own = two();
let n = 0;
own.next = function () { n++; return n < 4 ? { value: n * 10, done: false as const } : { value: undefined, done: true }; };
console.log([...outer(own)].join());
// an inner generator that runs its outer one
let self: Generator<number>;
function* bad(): Generator<number> { yield 1; self.next(); }
self = outer(bad());
self.next();
try { self.next(); } catch (e) { console.log((e as Error).message); }
console.log(show(self.next()));
// arrays, strings' iterators and user iterables
function* mix(): Generator<unknown> { yield* [1, 2]; yield* new Set(["a"]); yield* { *[Symbol.iterator]() { yield* two(); } }; }
console.log([...mix()].join());
// the generator prototype's next replaced
let holder: object = two();
while (!Object.prototype.hasOwnProperty.call(holder, "next")) holder = Object.getPrototypeOf(holder);
const proto = holder as { next: (this: unknown, v?: unknown) => IteratorResult<number> };
const saved = proto.next;
let calls = 0;
proto.next = function (v) { calls++; return saved.call(this, v); };
console.log([...outer(two())].join(), calls > 2);
proto.next = saved;
// in async generators, over sync and async ones
async function* ag(): AsyncGenerator<number, string> { yield 1; yield 2; return "r"; }
async function* ao(): AsyncGenerator<number> {
  const r = yield* ag();
  yield r.length;
  yield* two();
}
async function drain(name: string, g: AsyncGenerator<number>): Promise<void> {
  for await (const x of g) console.log(name, x);
}
void Promise.all([drain("a", ao()), drain("b", ao())]).then(() => console.log("end"));
