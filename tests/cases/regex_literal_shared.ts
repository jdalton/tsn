// Plain-string regex literals use the runtime's shared data-driven matcher (tsn_rm_literal), with no per-pattern function.
function esc(x: string): string {
  let r = "";
  for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); r += c < 32 || c > 126 ? "\\u" + c.toString(16).padStart(4, "0") : x[i]; }
  return r;
}
function show(m: RegExpExecArray | null): string {
  if (m === null) return "null";
  return m.index + ":" + esc(m[0]);
}
const inputs = ["", "a", "abc", "xxabcab", "ABC aBc", "_`_@", "é abc", "😀ab", "日AB", "ab\nab", "::(", "init!x"];
const res: RegExp[] = [/a/, /abc/, /^ab/, /ab/i, /_@/i, /ab/y, /::/, /\(/, /init!/, /^a/i, /B/i, /é/, /ab\n/, /\./];
for (let k = 0; k < res.length; k++) {
  let line = res[k].source + "/" + res[k].flags + ":";
  for (const s of inputs) line += " " + show(res[k].exec(s)) + (res[k].test(s) ? "T" : "F");
  console.log(esc(line));
}
const g = [/ab/g, /b/gi, /^a/g, /ab/gy, /x/g];
for (const re of g) {
  for (const s of inputs) {
    re.lastIndex = 0;
    let o = re.source + "/" + re.flags + " " + esc(s.replace(re, "[$&]")) + " " + s.split(re).length;
    re.lastIndex = 1;
    o += " " + show(re.exec(s)) + " " + re.lastIndex;
    console.log(esc(o));
  }
}
console.log("ab-ab".replaceAll(/ab/g, "X"), "a1a2".match(/a/g)!.length, "zAbab".search(/ab/i));
