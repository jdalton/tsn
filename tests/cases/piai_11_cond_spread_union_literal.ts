// pi's convertTools (api/google-shared.ts) as written: `{ name, description, ...(useParameters ? { parameters } : { parametersJsonSchema }) }`.
// The literal's type is itself a union of two object types, and which one it is depends on the condition at runtime; tsn needed the
// union member up front and stopped with "对象字面量对不上联合里的任何一种". The members are now stored as dictionaries.
interface Tool { name: string; description: string; parameters: Record<string, unknown> }

function sanitize(v: unknown): unknown {
  return v;
}
function rewrite(schema: unknown): unknown {
  return typeof schema === "object" && schema !== null ? { ...schema } : schema;
}

function convertTools(tools: Tool[], useParameters = false): { functionDeclarations: Record<string, unknown>[] }[] | undefined {
  if (tools.length === 0) return undefined;
  return [
    {
      functionDeclarations: tools.map((tool) => {
        return {
          name: tool.name,
          description: tool.description,
          ...(useParameters ? { parameters: sanitize(tool.parameters as unknown) } : { parametersJsonSchema: rewrite(tool.parameters) }),
        };
      }),
    },
  ];
}

const tools: Tool[] = [
  { name: "get_weather", description: "Weather", parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] } },
  { name: "noop", description: "Nothing", parameters: { type: "object" } },
];
console.log(JSON.stringify(convertTools(tools)));
console.log(JSON.stringify(convertTools(tools, true)));
const decl = convertTools(tools)![0].functionDeclarations[1];
console.log(Object.keys(decl).join(","), "parameters" in decl, decl["name"]);
