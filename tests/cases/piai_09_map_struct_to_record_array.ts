// pi's convertTools (api/google-shared.ts): `tools.map((tool) => …)` whose callback returns one of two object literals (a union group),
// returned as `Record<string, unknown>[]`: tsn stopped with "字段固定的对象转成字典（Record）还不支持" (the dictionary request only looked at
// a plain struct, not a union group's members).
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
        return useParameters
          ? { name: tool.name, description: tool.description, parameters: sanitize(tool.parameters as unknown) }
          : { name: tool.name, description: tool.description, parametersJsonSchema: rewrite(tool.parameters) };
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
console.log(convertTools([]) === undefined);
