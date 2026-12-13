// Tests Object.freeze and Object.hasOwn: a frozen config object still reads fine, and key existence is checked on dictionaries, dynamic values, and fixed-size objects.
interface Limits { readonly maxTokens: number; readonly retries: number; note?: string }

const DEFAULTS: Limits = Object.freeze({ maxTokens: 4096, retries: 3 });
const LEVELS: readonly string[] = Object.freeze(["low", "medium", "high"]);

const counts: Record<string, number> = {};
for (const word of ["a", "b", "a", "c", "a", "b"]) {
  if (Object.hasOwn(counts, word)) counts[word] += 1;
  else counts[word] = 1;
}

function describe(value: unknown): string {
  if (typeof value !== "object" || value === null) return "not-object";
  let out = "";
  for (const key of ["name", "size", "missing"]) out += key + "=" + Object.hasOwn(value, key) + " ";
  return out.trim();
}

const withNote: Limits = { maxTokens: 1, retries: 0, note: "x" };
console.log("defaults", DEFAULTS.maxTokens, DEFAULTS.retries, LEVELS.length, LEVELS[1]);
console.log("counts", counts["a"], counts["b"], counts["c"], Object.hasOwn(counts, "d"), Object.hasOwn(counts, "toString"));
console.log("dyn", describe({ name: "f", size: 2 }), "|", describe(5), "|", describe([1, 2]));
console.log("fixed", Object.hasOwn(DEFAULTS, "retries"), Object.hasOwn(DEFAULTS, "note"), Object.hasOwn(withNote, "note"), Object.hasOwn(withNote, "nope"));
