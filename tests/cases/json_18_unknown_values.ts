// Testing passing various things through unknown before output: primitives, freshly-written objects and arrays, typed objects, arrays, dictionaries, mixed and nested together.
interface Point { x: number; y: number }
interface Line { from: Point; to: Point; label?: string }

function dump(v: unknown): string {
  return JSON.stringify(v) ?? "undefined";
}
function pretty(v: unknown): string {
  return JSON.stringify(v, null, 2) ?? "undefined";
}

console.log(dump(1), dump("s"), dump(true), dump(null), dump(undefined), dump(NaN), dump(-0));
console.log(dump([1, "two", false, null, [3, [4]]]));
console.log(dump({ a: 1, b: "two", c: [true, null], d: { e: { f: [] } } }));

const p: Point = { x: 1, y: 2 };
const line: Line = { from: p, to: { x: 3, y: 4 } };
console.log(dump(p), dump(line), dump([p, p]));
console.log(pretty(line));

const nums: number[] = [1, 2, 3];
const strs: string[] = ["a", "b"];
const points: Point[] = [{ x: 0, y: 0 }, { x: 5, y: 5 }];
const rec: Record<string, number> = { one: 1, two: 2 };
const recPoints: Record<string, Point> = { origin: { x: 0, y: 0 } };
console.log(dump(nums), dump(strs), dump(points), dump(rec), dump(recPoints));
console.log(dump({ nums: nums, strs: strs, points: points, rec: rec, line: line }));
console.log(dump([nums, strs, points, rec, line, 5, "x"]));

const bag: unknown[] = [];
bag.push(p);
bag.push(nums);
bag.push(rec);
bag.push("text");
bag.push(line);
bag.push([points]);
console.log(dump(bag), bag.length);
console.log(pretty(bag[5]));

const holder: Record<string, unknown> = {};
holder["point"] = p;
holder["list"] = points;
holder["n"] = 1.5;
holder["nothing"] = undefined;
holder["nil"] = null;
console.log(dump(holder), Object.keys(holder).length);

line.label = "edited";
p.x = 100;
nums.push(4);
console.log(dump(bag[0]), dump(bag[1]), dump(bag[4]));

function wrap(v: unknown): unknown {
  return { wrapped: v, twice: [v, v] };
}
console.log(dump(wrap(p)), dump(wrap(nums)), dump(wrap(wrap(1))));

const maybe: Point | null = Math.max(1, 2) > 1 ? null : p;
const optional: Point | undefined = Math.max(1, 2) > 1 ? p : undefined;
console.log(dump(maybe), dump(optional), dump([maybe, optional]));
