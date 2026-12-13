// A value just created with no references elsewhere can be copied between the two representations (pi's contracts/schema.ts: arrSchema(items, limits(options, ...)))
type Bounds = { readonly min?: number; readonly max?: number };
function limits(options: Bounds, min: string, max: string): { [keyword: string]: number } {
  const result: { [keyword: string]: number } = {};
  if (options.min !== undefined) result[min] = options.min;
  if (options.max !== undefined) result[max] = options.max;
  return result;
}
type ArrOptions = { minItems?: number; maxItems?: number; uniqueItems?: boolean };
function arrSchema(items: string, options: ArrOptions = {}): string {
  return `${items}[${options.minItems ?? "-"}..${options.maxItems ?? "-"}]${options.uniqueItems ? "!" : ""}`;
}
console.log(arrSchema("s", limits({ min: 1 }, "minItems", "maxItems")));
console.log(arrSchema("n", limits({ min: 0, max: 4 }, "minItems", "maxItems")));
console.log(arrSchema("b"));
// An object type whose fields were modified: converting from a freshly created value can still copy
type Point = { x: number; y: number; z?: number };
type Flat = { x: number; y: number };
function mk(n: number): Flat {
  const p = { x: n, y: n * 2 };
  return p;
}
const q: Point = mk(3);
q.x = 10;
const r: Flat = { x: 1, y: 2 };
r.y = 5;
console.log(q.x, q.y, q.z, r.x, r.y);
