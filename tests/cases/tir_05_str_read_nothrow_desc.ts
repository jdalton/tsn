// String position reads that cannot throw (no exception check after them) and s.charCodeAt(i) in a loop counting down from
// s.length - 1 (proven in bounds, integer path): same results as Node, including the empty string and non-ASCII text.
function rev(s: string): number {
  let h = 0;
  for (let i = s.length - 1; i >= 0; i--) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
function rand(s: string, n: number): number {
  let h = 0, x = 12345;
  const len = s.length;
  for (let k = 0; k < n; k++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    h = (h * 31 + s.charCodeAt(x % len)) | 0;
  }
  return h;
}
function find(s: string, t: string): string {
  return [s.indexOf(t), s.lastIndexOf(t), s.includes(t), s.startsWith(t), s.endsWith(t), s.codePointAt(1), s.charCodeAt(99)].join(",");
}
try {
  console.log(rev("hello"), rev(""), rev("Café — 😀"), rand("abcdef", 1000), rand("", 3), rand("é😀", 50));
  console.log(find("abcabc", "bc"), find("", "x"), find("😀x", "x"));
} catch (e) {
  console.log("caught", e);
}
