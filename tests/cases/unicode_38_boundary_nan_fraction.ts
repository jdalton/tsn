// Tests boundary arguments of various methods (1): NaN, fractions, negative zero, and infinity on non-ASCII strings.
const s = "αβ😀γδ";
function show(x: string): string {
  return "[" + x + "]" + x.length;
}
console.log(s.length);
console.log(show(s.charAt(NaN)), show(s.charAt(1.9)), show(s.charAt(-0)), show(s.charAt(-0.9)), show(s.charAt(Infinity)), show(s.charAt(-Infinity)), show(s.charAt(5.5)));
console.log(s.charCodeAt(NaN), s.charCodeAt(2.5), s.charCodeAt(3.999), isNaN(s.charCodeAt(Infinity)), isNaN(s.charCodeAt(-1.5)), s.charCodeAt(-0.99));
console.log(s.codePointAt(2.7), s.codePointAt(3.2), s.codePointAt(NaN), s.codePointAt(Infinity) === undefined, s.codePointAt(-1) === undefined);
console.log(show(s.slice(NaN)), show(s.slice(NaN, NaN)), show(s.slice(0.9, 2.9)), show(s.slice(-1.9)), show(s.slice(2.5, Infinity)), show(s.slice(-Infinity, -4.5)), show(s.slice(Infinity)));
console.log(show(s.substring(NaN, 2.9)), show(s.substring(2.9, NaN)), show(s.substring(Infinity, 4)), show(s.substring(-Infinity, 1.5)), show(s.substring(3.5, 3.9)));
console.log(show(s.substr(NaN, 2.5)), show(s.substr(1.5, Infinity)), show(s.substr(-1.5, NaN)), show(s.substr(-2.9, 1.9)), show(s.substr(Infinity, 1)), show(s.substr(0, -Infinity)));
console.log(s.indexOf("γ", NaN), s.indexOf("γ", 4.9), s.indexOf("γ", 5.1), s.indexOf("γ", Infinity), s.indexOf("γ", -Infinity), s.indexOf("", 3.5), s.indexOf("", Infinity));
console.log(s.lastIndexOf("α", NaN), s.lastIndexOf("α", 0.9), s.lastIndexOf("α", -Infinity), s.lastIndexOf("δ", 4.9), s.lastIndexOf("δ", 5.0), s.lastIndexOf("", NaN), s.lastIndexOf("", 2.5));
console.log(s.includes("😀", 2.9), s.includes("😀", 3), s.includes("😀", NaN), s.startsWith("β", 1.9), s.startsWith("α", NaN), s.endsWith("β", 2.9), s.endsWith("α", NaN), s.endsWith("", NaN));
console.log(show(s.at(NaN) ?? "?"), show(s.at(2.5) ?? "?"), show(s.at(-0.5) ?? "?"), show(s.at(-1.5) ?? "?"), show(s.at(Infinity) ?? "?"), show(s.at(-Infinity) ?? "?"));
console.log(show(s.padStart(NaN, "x")), show(s.padStart(7.9, "é")), show(s.padEnd(6.1, "中")), show(s.padEnd(-Infinity, "x")), show("é".repeat(2.9)), show("é".repeat(NaN)), show("é".repeat(-0.9)));
console.log(s.split("", 2.9).length, s.split("", NaN).length, s.split("", -1).length, s.split("", Infinity).length, s.split("😀", 1.5).length, s.split("β", 4294967297).length);
console.log(s[NaN] === undefined, s[1.5] === undefined, s[-0] === "α", s[Infinity] === undefined, s[2] === "\ud83d", s[6] === undefined);
