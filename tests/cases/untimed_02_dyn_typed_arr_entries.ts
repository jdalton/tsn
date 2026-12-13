// superstruct's array() struct: `if (Array.isArray(value)) for (const [i, v] of value.entries()) yield ...` where value is unknown
// but the stored array has a fixed element type (string[], number[]). The iteration must be live: elements pushed between
// yields are visited, as in Node.
function* entries(value: unknown): Generator<[number, unknown]> {
  if (Array.isArray(value)) {
    for (const [i, v] of value.entries()) {
      yield [i, v];
    }
  }
}
function* plain(value: unknown): Generator<unknown> {
  if (Array.isArray(value)) {
    for (const v of value) yield v;
  }
}
function keysOf(value: unknown): number[] {
  const out: number[] = [];
  if (Array.isArray(value)) for (const k of value.keys()) out.push(k);
  return out;
}
const tags: string[] = ["t1", "t2"];
const nums: number[] = [1.5, 2, 3];
const rec = { tags, nums };
for (const [i, v] of entries(rec.tags)) console.log("tag", i, v);
for (const [i, v] of entries(nums)) console.log("num", i, v, typeof v);
for (const v of plain(rec.nums)) console.log("plain", v);
console.log(keysOf(tags).join(","));
// live: grows while being iterated
const grow: number[] = [1, 2];
for (const [i, v] of entries(grow)) {
  console.log("grow", i, v);
  if (grow.length < 5) grow.push((v as number) * 10);
}
const words: string[] = ["a", "b", "c"];
for (const v of plain(words)) {
  console.log("shrink", v);
  if (words.length > 2) words.pop();
}
const mixed: unknown[] = [1, "x", null];
for (const [i, v] of entries(mixed)) console.log("mixed", i, v);
