// Testing JSON.stringify's handling of undefined, NaN, Infinity: undefined in an object is skipped, in an array it becomes null; the same for functions.
interface Reading { id: number; value?: number; unit: string | undefined; note: string | null }
const r1: Reading = { id: 1, value: undefined, unit: undefined, note: null };
const r2: Reading = { id: 2, value: NaN, unit: "m", note: "ok" };
const r3: Reading = { id: 3, value: Infinity, unit: "", note: "" };
console.log(JSON.stringify(r1));
console.log(JSON.stringify(r2));
console.log(JSON.stringify(r3));
console.log(JSON.stringify([r1, r2, r3], null, 1));

const sparse: (number | undefined)[] = [1, undefined, 3, undefined];
console.log(JSON.stringify(sparse), JSON.stringify(sparse).length);
const nans: number[] = [NaN, 0 / 0, Infinity, -Infinity, 1 / 0, 0, -0];
console.log(JSON.stringify(nans));

interface Wrapper { inner: { a?: number; b?: number }; list: (string | undefined)[] }
const w: Wrapper = { inner: {}, list: ["x", undefined] };
console.log(JSON.stringify(w));
const w2: Wrapper = { inner: { a: undefined, b: 2 }, list: [] };
console.log(JSON.stringify(w2));

interface Handler { name: string; run: () => number; count: number }
const h: Handler = { name: "h", run: () => 1, count: 2 };
console.log(JSON.stringify(h), h.run());

const dyn: unknown[] = [1, undefined, null, "s", NaN, () => 0, [undefined], { k: undefined, j: null }];
console.log(JSON.stringify(dyn));

const rec: Record<string, number | undefined> = {};
rec["a"] = 1;
rec["b"] = undefined;
rec["c"] = NaN;
console.log(JSON.stringify(rec), Object.keys(rec).length);

function opt(n: number): number | undefined {
  return n > 0 ? n : undefined;
}
const o = { pos: opt(1), neg: opt(-1), zero: opt(0), list: [opt(2), opt(-2)] };
console.log(JSON.stringify(o));
console.log(JSON.stringify({ a: undefined, b: null, c: [undefined, null] }));
console.log(JSON.stringify(opt(5)), JSON.stringify(opt(-5)) ?? "none", JSON.stringify(opt(-5)) === undefined);

const back = JSON.parse(JSON.stringify(r1)) as Reading;
console.log(back.id, back.value === undefined, back.unit === undefined, back.note === null);
