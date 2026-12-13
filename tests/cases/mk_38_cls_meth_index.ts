// Reading/writing methods by a literal union of keys on a class instance (marked's renderer[prop] = ...): written into the instance's method field, read back as the current method
class R {
  pre = "<";
  heading(t: string): string { return this.pre + "h>" + t; }
  strong(t: string): string { return this.pre + "b>" + t; }
}
type K = "heading" | "strong";
function wrap(r: R, k: K, tag: string) {
  const prev = r[k];
  r[k] = (t: string) => "[" + tag + prev.call(r, t) + "]";
}
const r = new R();
const before = r.heading;
wrap(r, "heading", "1");
console.log(r.heading("a"), r.strong("s"), before.call(r, "b"));
wrap(r, "heading", "2");
console.log(r.heading("a"));
const after = r.heading;
console.log(after.call(r, "c"));
console.log(new R().heading("z"));
