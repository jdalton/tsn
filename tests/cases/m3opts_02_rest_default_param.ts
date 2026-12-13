// pi-ai's openObject (providers/schema-builders.ts): an options parameter with a `= {}` default is rest-destructured and the rest
// spread into another object literal; schema-like objects then go to JSON (key order as in Node).
interface Annotations { title?: string; description?: string; default?: unknown; }
type Props = Record<string, { type: string }>;
interface Schema { type: string; properties: Props; open?: boolean; title?: string; description?: string; additionalProperties?: true; }

function obj(properties: Props, options: Annotations & { open?: boolean } = {}): Schema {
  return { type: "object", properties, ...options };
}

function openObject(properties: Props, options: Annotations & { readonly additionalProperties?: true } = {}): Schema {
  const { additionalProperties, ...annotations } = options;
  const schema = obj(properties, { ...annotations, open: true });
  return additionalProperties ? { ...schema, additionalProperties } : schema;
}

console.log(JSON.stringify(openObject({ a: { type: "string" } })));
console.log(JSON.stringify(openObject({ a: { type: "string" } }, { description: "d", additionalProperties: true, title: "t" })));
console.log(JSON.stringify(openObject({}, { title: "only" })));
