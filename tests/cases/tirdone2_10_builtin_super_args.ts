// bugs.md 12-04 (B, D): super(…) / new of a built-in class with more arguments than its no-argument form.
class TomlDate extends Date {
  constructor(d: string) { super(d); }
}
console.log(new TomlDate("2020-01-02T03:04:05Z").toISOString());
const e = new TypeError("bad", { cause: "why" });
console.log(e.message, e instanceof TypeError);
class MyErr extends Error {
  constructor(msg: string, opts?: { cause?: unknown }) { super(msg, opts); this.name = "MyErr"; }
}
const m = new MyErr("m1", { cause: 1 });
console.log(m.name, m.message);
