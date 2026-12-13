function withoutRequired(schema: object): object {
  const { required: _required, ...rest } = schema as { required?: unknown };
  return rest;
}
const s = { type: "object", properties: { a: { type: "number" } }, required: ["a"] };
console.log(JSON.stringify(withoutRequired(s)));
console.log(JSON.stringify(withoutRequired({ type: "string" })));
// the named field is read from the real value and converted to its asserted type
function split(v: unknown): [number, object] {
  const { n, ...others } = v as { n: number };
  return [n + 1, others];
}
const [n, others] = split(JSON.parse('{"x":true,"n":41,"y":[1,2]}'));
console.log(n, JSON.stringify(others));
