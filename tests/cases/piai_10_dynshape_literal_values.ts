// pi's buildParams (api/google-generative-ai.ts) builds the GenAI SDK's GenerateContentConfig (a dynamic-shaped type: the SDK reads it
// by path) with `...(cond && { tools: convertTools(…) })`, where convertTools returns pi's own `{ functionDeclarations: … }[]`. The SDK then
// iterates `config.tools` (shouldDisableAfc). The array was boxed as an array of fixed structs, and reading it as an array of dynamic
// values stopped ("把一个元素类型固定的数组…经过 unknown / any 当成 any[] 来用"). Values put into a dynamic-shaped literal are now
// dynamic-shaped too.
interface FunctionDeclaration { name?: string; description?: string; parametersJsonSchema?: unknown }
interface Tool { functionDeclarations?: FunctionDeclaration[]; codeExecution?: Record<string, unknown> }
interface Config { systemInstruction?: string; tools?: Tool[]; temperature?: number; automaticContinuation?: boolean }

// the SDK's path reader (a parameter of type unknown read by computed key: what makes its types dynamic-shaped)
function getValueByPath(data: unknown, keys: string[]): unknown {
  for (const k of keys) {
    if (typeof data !== "object" || data === null) return undefined;
    data = (data as Record<string, unknown>)[k];
  }
  return data;
}

function isCallableTool(tool: Tool): boolean {
  return "callTool" in tool && typeof (tool as { callTool?: unknown }).callTool === "function";
}

function shouldDisableAfc(config: Config | undefined): boolean {
  let callable = false;
  for (const tool of config?.tools ?? []) {
    if (isCallableTool(tool)) {
      callable = true;
      break;
    }
  }
  return !callable;
}

function convertTools(names: string[]): { functionDeclarations: Record<string, unknown>[] }[] | undefined {
  if (names.length === 0) return undefined;
  return [{ functionDeclarations: names.map((name) => ({ name, description: "tool " + name, parametersJsonSchema: { type: "object" } })) }];
}

function build(names: string[], system: string): Config {
  return {
    ...(system && { systemInstruction: system }),
    ...(names.length > 0 && { tools: convertTools(names) }),
    automaticContinuation: false,
  };
}

for (const [names, system] of [[["get_weather", "noop"], "be terse"], [[], ""]] as [string[], string][]) {
  const config = build(names, system);
  console.log(shouldDisableAfc(config), JSON.stringify(config));
  console.log(JSON.stringify(getValueByPath(config, ["tools"])), Object.keys(config).join(","));
}
