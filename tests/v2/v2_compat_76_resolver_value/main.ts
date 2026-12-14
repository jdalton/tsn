import probe from "detached";
import resolveCjs from "resolver-map";
console.log(probe());

// Both runtime resolvers must select the most specific key before checking
// conditions. A blocked or unmatched target cannot fall through to "./*".
function probeMap(spec: string, esm: boolean): string {
  try {
    const target = esm ? import.meta.resolve(spec) : resolveCjs(spec);
    return target.split("/").pop()!;
  } catch (e: any) {
    return e.code;
  }
}
for (const sub of [
  "sync", "addon", "order", "blocked", "array",
  "items/index", "items/index.test", "items/exact", "items/blocked/index",
  "items/no-match/index", "more/a/b", "empty",
]) {
  const spec = "resolver-map/" + sub;
  console.log(sub, probeMap(spec, false), probeMap(spec, true));
}
