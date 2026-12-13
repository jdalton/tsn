// Array destructuring on a dynamic value (yaml's Collection.addIn: const [key, ...rest] = path, path: Iterable<unknown>)
function head(path: Iterable<unknown>): string {
  const [key, ...rest] = path;
  return String(key) + "/" + rest.length + "/" + JSON.stringify(rest);
}
const p: unknown[] = ["a", 1, true];
console.log(head(p), head([]), head(["only"]));
const parsed: unknown = JSON.parse('[[1, "x"], [2, "y"]]');
for (const pair of parsed as unknown[]) {
  const [n, s = "dflt"] = pair as unknown[];
  console.log(n, s);
}
const anyv: any = [5, 6];
const [f1, f2, f3] = anyv;
console.log(f1, f2, f3);
function* gen() { yield 1; yield 2; yield 3; }
console.log(head(gen()));
const s: unknown = "ab";
const [c1, c2, c3] = s as any;
console.log(c1, c2, c3);
// A nullable match result cast as string[] then destructured (yaml's Directives.tagName)
function tagParts(source: string) {
  const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s) as string[];
  return handle + "|" + suffix;
}
console.log(tagParts("!e!foo"), tagParts("!!str"));
