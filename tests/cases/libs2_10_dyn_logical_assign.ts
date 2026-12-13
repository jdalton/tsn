// ??=, ||=, &&= on a let without a type annotation or initial value (implicit any) (hono's _getQueryParam's encoded)
function probe(url: string, fast: boolean) {
  let encoded;
  if (fast) {
    encoded = /[%+]/.test(url);
    if (!encoded) return "plain";
  }
  encoded ??= /[%+]/.test(url);
  return encoded ? "enc" : "raw";
}
console.log(probe("a%20b", true), probe("ab", true), probe("a+b", false), probe("ab", false));
let x: any = undefined;
x ??= 3;
console.log(x);
x ??= 5;
console.log(x);
let y: any = 0;
y ||= "zero";
console.log(y);
let z: any = "s";
z &&= 7;
console.log(z);
let w: any = null;
w ??= "was null";
console.log(w);
