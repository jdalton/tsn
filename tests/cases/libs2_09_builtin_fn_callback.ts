// A few small patterns in hono: filter(Boolean), a built-in function as replace's replacement, ??= on a boolean variable
const parts = ["a", "", "b", ""].filter(Boolean);
console.log(parts.join(","), [0, 1, 2, NaN].filter(Boolean).length);
console.log("a b\tc\\d".replace(/[\\\t\n\r ]/g, encodeURIComponent));
function decodeLike(url: string, known?: boolean) {
  let encoded: boolean | undefined = known;
  encoded ??= /[%+]/.test(url);
  return encoded;
}
console.log(decodeLike("a%20b"), decodeLike("ab"), decodeLike("ab", true));
