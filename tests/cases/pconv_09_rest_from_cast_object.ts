// pi coding-agent/src/core/pi-ai-schemas.ts: `const { required: _required, ...rest } = schema as { required?: unknown }` where schema is
// `object` (a JSON schema): rest keeps every other key of the real object.
function withoutRequired(schema: object): object {
  const { required: _required, ...rest } = schema as { required?: unknown };
  return rest;
}
const s = { type: "object", properties: { a: { type: "number" } }, required: ["a"], additionalProperties: false };
console.log(JSON.stringify(withoutRequired(s)));
console.log(JSON.stringify(withoutRequired({ required: [] })));
console.log(JSON.stringify(s));
