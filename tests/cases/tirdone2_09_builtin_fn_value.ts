// bugs.md 12-04 (B, D): a built-in function used as a value (`s.replace(re, encodeURIComponent)`) is a shell with its signature.
const s = "a b&c/d";
console.log(s.replace(/[ &]/g, encodeURIComponent));
console.log(["x y", "é"].map(encodeURIComponent).join(","), ["%20", "%C3%A9"].map(decodeURIComponent).join(","));
const enc: (v: string) => string = encodeURI;
console.log(enc("a b/?"));
