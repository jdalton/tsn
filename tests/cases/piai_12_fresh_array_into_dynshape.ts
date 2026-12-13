// After piai_10: pi's `{ functionDeclarations: tools.map(…) }` (declared `Record<string, unknown>[]`) is a dynamic-shaped object, and the
// GenAI SDK's tTool iterates `tool.functionDeclarations` as FunctionDeclaration[] (an array of dynamic values) and writes into the elements.
// The mapped array was boxed as a typed array of dictionaries, which that view cannot read ("把一个元素类型固定的数组…当成 any[] 来用").
// It is freshly created, so it is stored as a plain array of dynamic values.
interface FunctionDeclaration { name?: string; description?: string; parameters?: Record<string, unknown>; parametersJsonSchema?: unknown }
interface Tool { functionDeclarations?: FunctionDeclaration[] }
interface Config { tools?: Tool[]; temperature?: number }

function getValueByPath(data: unknown, keys: string[]): unknown {
  for (const k of keys) {
    if (typeof data !== "object" || data === null) return undefined;
    data = (data as Record<string, unknown>)[k];
  }
  return data;
}

// the SDK side
function tTool(tool: Tool): Tool {
  if (tool.functionDeclarations) {
    for (const fd of tool.functionDeclarations) {
      if (fd.parameters && !Object.keys(fd.parameters).includes("$schema")) fd.parameters = { ...fd.parameters, checked: true };
      if (!fd.parametersJsonSchema) fd.parametersJsonSchema = { type: "object" };
    }
  }
  return tool;
}

// the pi side
function convertTools(names: string[], legacy: boolean): { functionDeclarations: Record<string, unknown>[] }[] {
  return [{ functionDeclarations: names.map((name) => ({ name, ...(legacy ? { parameters: { type: "object" } } : { parametersJsonSchema: { type: "string" } }) })) }];
}

for (const legacy of [false, true]) {
  const config: Config = { tools: convertTools(["a", "b"], legacy), temperature: 0 };
  const tools = (config.tools ?? []).map(tTool);
  console.log(JSON.stringify(tools), JSON.stringify(getValueByPath(config, ["tools"])));
}
