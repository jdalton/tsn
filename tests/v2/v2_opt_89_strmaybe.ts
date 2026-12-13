// String.prototype natives on receivers that may be strings (IPred::StrMaybe): a run-time string test takes the native,
// anything else (String objects, objects with their own methods, arrays, numbers, null) the generic method call.
function norm(value: any): any {
  if (typeof value !== "string") return value;
  const t = value.trim();
  if (t.indexOf(":") > 0) return t.slice(0, t.indexOf(":")).toLowerCase();
  return t.toUpperCase();
}
console.log(norm("  Key:val "), norm(" abc "), norm(5), norm(null));
function low(x: string | { toLowerCase(): string } | string[]): unknown {
  return (x as any).toLowerCase === undefined ? "none" : (x as any).toLowerCase();
}
console.log(low("ABC"), low({ toLowerCase: () => "own" }), low(["A"]), low(new String("WRAP") as any));
const splitters = ["-", "_", "/", "."];
function words(s: string): string[] {
  const out: string[] = [];
  let buf = "";
  for (const ch of s) {
    if (splitters.includes(ch)) {
      out.push(buf);
      buf = "";
    } else buf += ch.toLowerCase();
  }
  out.push(buf);
  return out;
}
console.log(words("Foo-Bar_baz/QUX.x").join(" "));
const xs: any[] = ["a,b", ["c", "d"], { split: (sep: string) => "own split " + sep }, 42];
for (const x of xs) {
  try {
    console.log(String(x.split(",")), x.includes ? x.includes("b") : "-", x.startsWith ? x.startsWith("a") : "-");
  } catch (e) {
    console.log((e as Error).constructor.name);
  }
}
// undefined / null receivers throw TypeError through the generic path; a String.prototype method borrowed on an object
function at(x: any, i: number) {
  return x.charAt(i);
}
try {
  at(undefined, 0);
} catch (e) {
  console.log((e as Error).constructor.name);
}
console.log(at("xyz", 1), at({ charAt: String.prototype.charAt, toString: () => "obj" }, 1));
// arguments that are objects (ToString on them) and a receiver string from a number
const sep = { toString: () => "-" };
console.log("a-b-c".indexOf(sep as any), " \n\r\t".includes(String.fromCharCode(10)), " \n\r\t".includes("x"));
