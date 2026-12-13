// w-v2v1 2.7 (mitt's emit calls each handler of a list through the generic call, rt/tsn2_obj.h tsn2_call): the function-object
// fast path, and the out-of-line path for a value that is no function object — a Proxy (with and without an apply trap) and
// values that are not callable (TypeError messages) — reached from callbacks in arrays, Map values and object fields.
const list: Array<(n: number) => void> = [];
let acc = 0;
for (let i = 0; i < 50; i++) list.push((n) => { acc += n + i; });
const all = new Map<string, Array<(n: number) => void>>([["k", list]]);
for (let r = 0; r < 100; r++) all.get("k")!.slice().map((h) => { h(r); });
console.log("acc", acc);

const target = function (this: unknown, a: number, b: number) { return a * 10 + b; };
const plain = new Proxy(target, {});
const trapped = new Proxy(target, { apply(t, self, args: number[]) { return "trap:" + t.apply(self, args as [number, number]) + ":" + args.length; } });
const calls: Array<(a: number, b: number) => unknown> = [target, plain, trapped, (a, b) => a - b];
for (const f of calls) console.log(f(4, 2));

const notFns: unknown[] = [undefined, null, 3, "str", {}, [1], Symbol("s")];
for (const v of notFns) {
  const f = v as (x: number) => void;
  try { f(1); console.log("no throw"); } catch (e) { console.log((e as Error).constructor.name); }
}
const holder: { cb?: (x: number) => number } = {};
try { holder.cb!(1); } catch (e) { console.log((e as Error).constructor.name); }
holder.cb = (x) => x + 1;
console.log(holder.cb(1));
const revocable = Proxy.revocable(target, {});
const rf = revocable.proxy as unknown as (a: number, b: number) => number;
console.log(rf(1, 2));
revocable.revoke();
try { rf(1, 2); } catch (e) { console.log((e as Error).constructor.name); }
