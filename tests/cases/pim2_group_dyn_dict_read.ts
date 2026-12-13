// A dictionary field that a union group stores as a dynamic value (the members disagree on its value type), read by key after
// narrowing (openai buildRequest: `options.__metadata?.["finalizeMultipart"] === true` then `options.__metadata["…"]`): the stored value
// was handed to the dictionary read unconverted (invalid C).
type A = { kind: "a"; meta?: Record<string, unknown> };
type B = { kind: "b"; meta?: Record<string, string>; n: number };
type U = A | B;
function read(o: A): string {
  if (o.meta?.["x"] === true) {
    return "yes " + String(o.meta["y"]);
  }
  return "no";
}
const us: U[] = [{ kind: "a", meta: { x: true, y: 2 } }, { kind: "b", meta: { x: "s" }, n: 1 }];
for (const u of us) console.log(u.kind === "a" ? read(u) : u.n);
