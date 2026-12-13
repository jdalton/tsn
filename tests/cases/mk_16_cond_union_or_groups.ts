const re = /([a-z])|(\d)|(_)/;
function f(src: string, prev: string): string {
  const m = re.exec(src);
  if (!m) return "none";
  if (m[3] && prev.match(/\w/)) return "skip";
  if ((m[1] || m[2]) && prev.match(/x/)) return "x";
  return "ok:" + (m[1] || m[2] || "");
}
console.log(f("_", "a"), f("_", "-"), f("a", "x"), f("3", "y"), f("-", ""));
