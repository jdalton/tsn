// Module namespace objects (`import * as ns`) as values of a `Record<string, unknown>` (pi's coding-agent virtual-modules.ts
// `VIRTUAL_MODULES = { typebox: bundledTypebox, … }`): each is a dict of dynamic values with the namespace's sorted keys.
import * as tools from "./tools.ts";
import * as shapes from "./shapes.ts";

export const MODULES: Record<string, unknown> = {
  tools,
  "tools/alias": tools,
  shapes,
};

function describe(name: string): string {
  const m = MODULES[name] as Record<string, unknown> | undefined;
  if (m === undefined) return `${name}: missing`;
  return `${name}: ${Object.keys(m).join(",")}`;
}

console.log(describe("tools"), "|", describe("shapes"), "|", describe("nope"));
const t = MODULES["tools"] as typeof tools;
console.log(t.version, t.limit, t.double(21), new t.Box(4).twice, t.zebra.name);
const s = MODULES.shapes as typeof shapes;
console.log(s.circle.kind, s.square.kind, MODULES["tools"] === MODULES["tools/alias"]);
console.log(shapes.circle === s.circle, tools.double(1));
