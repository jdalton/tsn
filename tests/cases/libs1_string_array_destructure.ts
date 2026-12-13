// Array destructuring on a string: split by code point (path-to-regexp's const [first] = token.value)
const s = "a😀bc";
const [first, second, , fourth] = s;
console.log(first, second, fourth);
function head(v: string): string {
  const [c = "?"] = v;
  return c;
}
console.log(head("xyz"), head(""));
