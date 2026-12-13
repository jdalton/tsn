// WS4: a built-in array method on a cast receiver whose storage differs from the cast type (hljs's swift grammar:
// `(STRING.variants as any[]).forEach(...)` on an array of object literals).
const STRING = { variants: [{ begin: "a", relevance: 1 }, { begin: "b", relevance: 2 }] };
let out = "";
(STRING.variants as any[]).forEach((variant: any) => {
  out += variant.begin + ":" + variant.relevance + " ";
});
const nums = [3, 1, 2];
console.log(out, (nums as number[]).map((x) => x * 2).join(","), (STRING.variants as any[]).map((v: any) => v.begin).join(""));
