import d from "./data/models.json" with { type: "json" };

export function same(x: unknown): boolean {
  return x === d;
}

export function info(): void {
  console.log("lib sees", d.b.name, d.b.nested.deep[0].k);
}
