// JSON fast paths (rt/tsn2_json.h): keys matched against any of a class's transitions (several shapes from one root, keys that are
// prefixes of each other, duplicates, __proto__), array elements whose key string is made only for toJSON / a replacer, the
// circular-structure message through arrays, numbers written in place (tsn2_numfmt: few decimals, many digits, exponents), keys
// and strings that need escapes.
const show = (v: unknown): string => JSON.stringify(v);

// shapes from one root class, in turns; keys that are prefixes of other keys; a repeated key; __proto__ as an own key
const src = '[' + [
  '{"id":1,"name":"a","tags":["x","y"]}', '{"x":1,"y":2}', '{"id":2,"name":"b","tags":[]}', '{"i":3,"id":4,"idx":5}',
  '{"idx":6,"id":7,"i":8}', '{"x":3,"y":4,"x":5}', '{"a\\"b":1,"a":2}', '{"__proto__":{"p":1},"q":2}', '{"k\\u0041":1,"kA":2}',
  '{"id":9,"name":"c","tags":["z"],"extra":true}', '{}', '{"x":{"y":{"x":{"y":null}}}}',
].join(',') + ']';
const parsed = JSON.parse(src) as Record<string, unknown>[];
console.log(show(parsed));
console.log(parsed.map((o) => Object.keys(o).join("|")).join(" / "));
const proto = parsed[7];
console.log(Object.getPrototypeOf(proto) === Object.prototype, show(Object.getOwnPropertyDescriptor(proto, "__proto__")));
for (let r = 0; r < 3; r++) {   // the same shapes again (the classes and transitions exist now)
  const again = JSON.parse(src) as Record<string, unknown>[];
  console.log(show(again) === show(parsed), again[5].x, again[8].kA);
}

// toJSON and replacers see array indexes as string keys
const seen: string[] = [];
const tj = { toJSON(k: string) { seen.push(typeof k + ":" + k); return "T" + k; } };
console.log(show([tj, [tj, tj], { a: tj, b: [null, tj] }]), seen.join(","));
console.log(JSON.stringify([1, [2, 3], { k: [4] }], (k, v) => (typeof v === "number" ? `${typeof k}:${k}=${v}` : v)));
console.log(JSON.stringify({ a: [10, 20] }, function (this: unknown, k: string, v: unknown) { return Array.isArray(this) ? Number(k) * 100 : v; }));

// the circular-structure message names indexes and keys
const c1: unknown[] = [1, 2]; c1.push({ back: c1 });
const c2: Record<string, unknown> = { list: [0, 1, 2, [3]] }; ((c2.list as unknown[])[3] as unknown[]).push(c2);
const c3: unknown[] = []; c3[5] = c3;
for (const c of [c1, c2, c3]) { try { JSON.stringify(c); console.log("no error?"); } catch (e) { console.log((e as Error).message); } }

// numbers: integers, a few decimals, many digits, small and large exponents, -0, NaN, Infinity
const nums: number[] = [0, -0, 1, -1, 0.5, 0.1 + 0.2, 1 / 3, 2 / 3, 12.25, 3.14159, 0.000001, 0.0000012, 1e-7, 123456789.123456,
  999999999.5, 999999999.999999, 1e9 + 0.5, 1e21, 1e-300, 5e-324, 1.7976931348623157e308, NaN, Infinity, -Infinity, 2 ** 53, 2 ** 53 + 2];
for (let i = 1; i < 2000; i += 37) nums.push(i * 3.14159, i / 7, -i * 0.001, i * 1e-6, i * 0.1);
console.log(show(nums));
const back = JSON.parse(show(nums)) as (number | null)[];
console.log(back.every((x, i) => (x === null ? !isFinite(nums[i]) : Object.is(x, nums[i]) || (x === 0 && nums[i] === 0))));
console.log(nums.map(String).join(" ").length, nums.map((n) => `${n}`).join("") === nums.map(String).join(""));

// keys and strings with escapes, one- and two-byte
const esc = { 'q"k': 'v"', "b\\k": "\\", "n\nk": "\t", "日本": "語", "eé": "ÿ", "c\u0001": "\u001f", "s\ud800": "\udc00" };
const se = show(esc);
console.log(se, show(JSON.parse(se)) === se);
const big: Record<string, string> = {};
for (let i = 0; i < 40; i++) big["key" + i + (i % 3 === 0 ? '"' : "")] = "v".repeat(i) + (i % 5 === 0 ? "\n" : "");
const sb = show(big);
console.log(sb.length, show(JSON.parse(sb)) === sb);

// pretty printing still indents (the indent string is only made when there is a gap)
console.log(JSON.stringify({ a: [1, { b: 2 }], c: {} }, null, 2));
console.log(JSON.stringify([[], [[]], {}], null, "--"));
