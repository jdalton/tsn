// Testing several miscellaneous patterns: an output function whose result may be undefined, indentation from parsed config, reading message directly without narrowing after catching an error,
// using as on the parse result, and handing the parsed array to a typed function.
function encode(v: unknown): string | undefined {
  return JSON.stringify(v);
}
console.log(encode(1), encode("s"), encode(undefined), encode([undefined]), encode(null), encode(() => 1));
console.log(encode(undefined) === undefined, encode(0) === undefined, (encode(undefined) ?? "fallback").length, `${encode(undefined)}`);

const opts = JSON.parse('{"indent":2,"tab":"\\t","none":null,"flag":true,"wide":4}');
console.log(JSON.stringify([1, [2]], null, opts.indent));
console.log(JSON.stringify({ a: [1] }, null, opts.tab));
console.log(JSON.stringify([1], null, opts.none), JSON.stringify([1], null, opts.flag), JSON.stringify([1], null, opts.missing));

function pretty(v: unknown, indent?: number): string {
  return JSON.stringify(v, null, indent) ?? "";
}
console.log(pretty({ a: 1 }), pretty({ a: 1 }, 1), pretty([], 3), pretty(undefined, 2) === "");

try {
  throw new Error("boom");
} catch (e) {
  const x: any = e;
  console.log(x.message, x.name, typeof x.message, x.message.length);
}
try {
  JSON.parse("{");
} catch (e) {
  const x: any = e;
  console.log(x.name + ": " + x.message);
}

const data = JSON.parse('{"count":3,"title":"report","ratio":0.25,"ready":true,"tags":["x","y","z"],"rows":[{"n":1},{"n":2}]}');
console.log((data.title as string).toUpperCase(), (data.count as number).toFixed(1), (data.ratio as number) * 4, (data.ready as boolean) ? "go" : "wait");
console.log((data.title as string).length + (data.count as number), (data.tags as string[]).length, (data.rows as { n: number }[]).length);

function joinTags(tags: string[]): string {
  return tags.join("/");
}
function sumRows(rows: { n: number }[]): number {
  let s = 0;
  for (const r of rows) s += r.n;
  return s;
}
console.log(joinTags(data.tags), sumRows(data.rows), joinTags(data.tags as string[]).length);
for (const r of data.rows as { n: number }[]) console.log(r.n * 10);
for (const t of data.tags as string[]) console.log(t.toUpperCase());

const title: string = data.title;
const count: number = data.count;
const tags: string[] = data.tags;
console.log(title.slice(0, 3), count + 1, tags.map((t) => t + t).join(","));

const maybe = data.missing as string | undefined;
const present = data.title as string | undefined;
console.log(maybe ?? "none", present ?? "none", maybe === undefined);

const u: unknown = data.count;
const v: unknown = data.tags;
console.log(typeof u === "number" ? u + 1 : -1, Array.isArray(v) ? v.length : -1);
