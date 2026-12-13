// scule: `Array.isArray(str) ? str : split(str)` where the condition is decided in a generic instance, followed by an array method call
type Split<T extends string> = string[];
function split<T extends string>(s: T): Split<T> { return s.split("-"); }
function f<T extends string | readonly string[]>(str?: T): string {
  return str
    ? (Array.isArray(str) ? str : split(str as string)).map((p: string) => p.toUpperCase()).join("")
    : "";
}
function g<T extends string | readonly string[]>(str: T): number {
  const parts = Array.isArray(str) ? str : split(str as string);
  return parts.filter((p: string) => p.length > 1).length;
}
console.log(f("abc-de"), f(["x", "yz"]), f(""));
console.log(g("a-bc-def"), g(["a", "bb"]));
function upperFirst<S extends string>(s: S): Capitalize<S> {
  return (s ? s[0].toUpperCase() + s.slice(1) : "") as Capitalize<S>;
}
function lowerAll<S extends string>(s: S): Lowercase<S> {
  return s.toLowerCase() as Lowercase<S>;
}
const w: string = "hello";
console.log(upperFirst(w), upperFirst("x"), upperFirst(""), lowerAll(w + "ABC"));
console.log(["a", "bc"].map((p: string) => upperFirst(p)).join("-"));
// In this instance str is `"" | string[]`: the condition is only known at runtime, and both branches are string[]
function h<T extends string | readonly string[]>(str?: T): string {
  return f(str || "");
}
console.log(h(["Ab", "c"]), h("x-y"), h());
const ins: string[] = ["q-r", "s"];
for (const s of ins) console.log(f(s), g(s), h(s));
