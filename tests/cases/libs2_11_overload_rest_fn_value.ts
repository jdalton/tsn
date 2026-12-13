// An overloaded generic function used as a value (valibot's `reference: optional`): the implementation-body copy is used
interface Schema {
  kind: string;
  reference: (...args: any[]) => Schema;
  n: number;
}
export function optional<const T extends number>(n: T): Schema;
export function optional<const T extends number, const D extends string>(n: T, d: D): Schema;
export function optional(n: number, d?: string): Schema {
  return { kind: "optional" + (d ?? ""), reference: optional, n };
}
function plain(n: number): Schema;
function plain(n: number, extra: boolean): Schema;
function plain(n: number, extra?: boolean): Schema {
  return { kind: extra ? "plain+" : "plain", reference: plain, n };
}
const a = optional(1);
const b = a.reference(2, "x");
console.log(a.kind, b.kind, b.n, a.reference === optional);
const c = plain(3);
console.log(c.kind, c.reference(4, true).kind, c.reference === plain);
// An arrow function that also has its own ...rest passed to a rest type (hono's mergePath)
const mergePath: (...paths: string[]) => string = (base: string | undefined, sub: string | undefined, ...rest: string[]): string => {
  if (rest.length) return mergePath(mergePath(base!, sub!), ...rest);
  return (base ?? "") + "|" + (sub ?? "-");
};
console.log(mergePath("/a"), mergePath("/a", "/b"), mergePath("/a", "/b", "/c", "/d"));
