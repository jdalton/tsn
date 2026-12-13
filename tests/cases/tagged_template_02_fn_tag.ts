// Tagged templates with a function tag (@anthropic-ai/sdk's path`/v1/files/${id}`): tag evaluated first, then the substitutions in order;
// the strings array is the cooked segments and is the same array on every evaluation of a call site.
function encodePath(str: string): string {
  return str.replace(/[^A-Za-z0-9\-._~!$&'()*+,;=:@]+/g, encodeURIComponent);
}
const createPathTag = (enc = encodePath) =>
  function path(statics: readonly string[], ...params: readonly unknown[]): string {
    if (statics.length === 1) return statics[0]!;
    let postPath = false;
    return statics.reduce((prev, cur, i) => {
      if (/[?#]/.test(cur)) postPath = true;
      const v = params[i];
      const encoded = (postPath ? encodeURIComponent : enc)("" + v);
      return prev + cur + (i === params.length ? "" : encoded);
    }, "");
  };
const path = createPathTag();

function log(tag: string): (s: readonly string[], ...v: number[]) => string {
  console.log("tag", tag);
  return (s, ...v) => s.join("|") + " " + v.join(",");
}
function n(x: number): number {
  console.log("sub", x);
  return x;
}
const seen: (readonly string[])[] = [];
function same(s: readonly string[], a: string): string {
  seen.push(s);
  return s[0] + a + s[1];
}

console.log(path`/v1/files/${"a b/c"}/content`);
console.log(path`/v1/models`);
console.log(path`/v1/x/${42}?q=${"a&b"}`);
console.log(log("first")`a${n(1)}b${n(2)}c`);
console.log(`\tcooked`.length, ((s: readonly string[]) => s[0].length)`\tcooked`);
for (let i = 0; i < 2; i++) same`<${String(i)}>`;
console.log(seen[0] === seen[1], seen.length);
