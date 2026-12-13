// name in obj, where obj is an object with declared fields and name is a runtime string (pi's compat-schema mergeCompatProperties)
function check<const O extends Record<string, unknown>>(names: string[], overrides: O): string {
  return names.map((n) => (n in overrides ? n + ":y" : n + ":n")).join(",");
}
console.log(check(["a", "b", "c", "toString"], { a: 1, c: "x" }));
console.log(check(["a"], {}));
interface Opts { a: number; b?: string; c?: number }
const fixed: Opts = { a: 1, b: "x" };
const later: Opts = { a: 2 };
later.c = 5;
for (const o of [fixed, later]) console.log(["a", "b", "c", "d"].map((k) => k in o).join(","));
const lit = { a: 1 };
console.log("toString" in lit, "valueOf" in lit, "a" in lit, "constructor" in lit);
