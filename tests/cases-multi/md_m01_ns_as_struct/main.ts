// `import * as ns` passed where a plain object type is wanted (micromark: combineExtensions([defaultConstructs, ...extensions])).
import * as defaults from "./constructs.ts";
interface Extension { flow?: Record<string, string[]>; text?: Record<string, string[]>; document?: Record<string, string[]>; disable?: Record<string, string[] | undefined> }
function combine(list: Extension[]): Record<string, Record<string, string[]>> {
  const all: Record<string, Record<string, string[]>> = {};
  for (const ext of list) {
    // hooks read by a fixed list (enumerating a namespace-built struct is refused, see tests/found/md/md_f04_ns_enum_order)
    for (const hook of ["disable", "flow", "text", "document"] as const) {
      const right = ext[hook];
      if (!right) continue;
      const left = all[hook] || (all[hook] = {});
      for (const code in right) (left[code] || (left[code] = [])).push(...(right[code] || []));
    }
  }
  return all;
}
const user: Extension[] = [{ text: { "126": ["strike"] }, disable: { null: ["codeIndented"] } }];
console.log(JSON.stringify(combine([defaults, ...user])));
