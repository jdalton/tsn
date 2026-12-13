// `x.constructor === Object` on unknown (valibot's _merge.ts checks whether it is a plain object)
export {};
function plain(v: unknown): boolean {
  return v !== null && typeof v === "object" && (v as any).constructor === Object;
}
function notPlain(v: unknown): boolean {
  if (v) return v.constructor !== Object;
  return (v as any).constructor !== Object;
}
class K { a = 1; }
const vals: unknown[] = [{ a: 1 }, [1, 2], new K(), "s", 3, JSON.parse('{"x":[1]}'), Object.create(null)];
for (const v of vals) console.log(plain(v));
console.log(notPlain({ b: 2 }), notPlain([3]), notPlain(4));
try {
  console.log(notPlain(undefined));
} catch (e) {
  console.log((e as Error).message);
}
