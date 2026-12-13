// A property table assembled at runtime (typed as TProperties, keys added one by one) passed to Type.Object: pi's theme-schema.ts does exactly this
import { type TProperties, Type } from "typebox";
import { Compile } from "typebox/compile";

function color(description?: string) {
  return Type.Union([Type.String(), Type.Integer({ minimum: 0, maximum: 255 })], description ? { description } : {});
}
function props(tokens: Record<string, { description: string; fallback?: string }>): TProperties {
  const properties: TProperties = {};
  for (const [name, d] of Object.entries(tokens)) {
    const schema = color(d.description);
    properties[name] = d.fallback === undefined ? schema : Type.Optional(schema);
  }
  return properties;
}
const S = Type.Object(props({ accent: { description: "a" }, border: { description: "b", fallback: "accent" } }), { additionalProperties: false });
console.log(JSON.stringify(S));
const v = Compile(S);
for (const text of ['{"accent":"#fff"}', '{"accent":300}', '{"border":1}', '{"accent":1,"zz":2}']) {
  const x: unknown = JSON.parse(text);
  console.log(v.Check(x), JSON.stringify(v.Errors(x)));
}
