// const e = raw as Record<string, unknown> (raw is a dynamic value): the variable still stores a dynamic value; e[k], k in e, e[k] = v all go through the dynamic-value path
// (before the merge: reading e gave a dynamic value, but the subscript-read path treated it as a dictionary - the generated C types did not match)
function f(text: string): Record<string, string> {
  const raw: unknown = JSON.parse(text);
  const env: Record<string, string> = {};
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    const e = raw as Record<string, unknown>;
    for (const k of Object.keys(e)) env[k] = String(e[k]);
    console.log("a" in e, "zz" in e, e["b"]);
    e["c"] = 3;
    console.log(Object.keys(e).join(","), e["c"]);
  }
  return env;
}
console.log(JSON.stringify(f('{"a":1,"b":"x"}')));
// Object.prototype.toString.call(x): an fn.call that is not a function value (after the merge it is intercepted by the fn.call path first, reporting "using the class itself as a value is not supported yet")
function isPlain(x: unknown): boolean {
  if (Object.prototype.toString.call(x) !== "[object Object]") return false;
  const p = Object.getPrototypeOf(x);
  return p === null || p === Object.prototype;
}
console.log(isPlain({}), isPlain([1]), isPlain("s"), isPlain(null));
