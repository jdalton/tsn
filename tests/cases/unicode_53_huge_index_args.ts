// Tests very large index arguments: infinity, 2 to the 63rd/64th power, 1e300, and the like must not fetch anything on either pure-ASCII or non-ASCII strings.
const big: number[] = [Infinity, -Infinity, 1e300, -1e300, 2 ** 31, 2 ** 32, 2 ** 53, 2 ** 63, 2 ** 64, -(2 ** 63), -(2 ** 64), 4294967296.5, 18446744073709551616, 9223372036854775808, NaN];
const strs: string[] = ["hello world, plain ascii text", "short", "héllo wörld — 非 ASCII 的一段文字 😀", "短😀"];
function show(x: string): string {
  return x.length + ":" + x;
}
for (const s of strs) {
  let line = "";
  for (const b of big) {
    const c = s.charCodeAt(b);
    const p = s.codePointAt(b);
    line += (isNaN(c) ? "N" : "" + c) + "/" + (p === undefined ? "U" : "" + p) + "/" + s.charAt(b).length + "/" + (s[b] === undefined ? "U" : "D") + "/" + (s.at(b) === undefined ? "U" : "D") + " ";
  }
  console.log(line);
  line = "";
  for (const b of big) line += show(s.slice(b)).length + "," + s.slice(0, b).length + "," + s.substring(b).length + "," + s.substring(2, b).length + "," + s.substr(b).length + "," + s.substr(1, b).length + " ";
  console.log(line);
  line = "";
  for (const b of big) line += s.indexOf("l", b) + "," + s.lastIndexOf("l", b) + "," + s.indexOf("", b) + "," + s.lastIndexOf("", b) + "," + (s.includes("o", b) ? 1 : 0) + (s.startsWith("h", b) ? 1 : 0) + (s.endsWith("d", b) ? 1 : 0) + (s.startsWith("", b) ? 1 : 0) + " ";
  console.log(line);
  line = "";
  for (const b of big) line += s.split("", b).length + "," + s.split(" ", b).length + "," + (b < 100 ? s.padStart(b, "*").length : -1) + " ";
  console.log(line);
}
console.log("abc".repeat(0).length, "".repeat(2 ** 40).length, "".repeat(1e300).length, "abc".padEnd(-(2 ** 63), "x"), "abc".padStart(-Infinity, "x"));
console.log(String.fromCharCode(2 ** 32 + 65, 2 ** 53 + 66, -(2 ** 32) + 67, 1e300, Infinity, -Infinity).length, String.fromCharCode(2 ** 32 + 65, 65536 * 7 + 66, -(2 ** 32) + 67).slice(0, 3));
