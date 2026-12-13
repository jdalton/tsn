export {};
// runtime TypeErrors are Error objects that can be caught, with Node's messages
const u: any = undefined;
const n: any = null;
const o: any = { a: { b: 1 }, f: 3 };
function attempt(label: string, f: () => any): void {
  try {
    console.log(label, "ok", f());
  } catch (e: any) {
    console.log(label, e.name + ":", e.message, e instanceof TypeError);
  }
}
attempt("read undefined", () => u.foo);
attempt("read null", () => n.bar);
attempt("read nested", () => o.missing.deep);
attempt("write undefined", () => { u.x = 1; });
attempt("write null", () => { n["y"] = 2; });
attempt("call number", () => o.f());
attempt("call missing method", () => o.nothing());
attempt("call variable", () => { const g: any = 5; return g(); });
attempt("call nested", () => o.a.b());
attempt("call element", () => o["f"]());
attempt("new non-callable", () => new o());
attempt("instanceof object", () => u instanceof o);
attempt("instanceof number", () => o instanceof (o.f));
attempt("map callback", () => [1, 2].map(o.f));
const empty: number[] = [];
attempt("reduce empty", () => empty.reduce((a: number, b: number) => a + b));
attempt("ok", () => o.a.b + 1);
// an exception inside a callback stops the native loop
let seen = 0;
try {
  [1, 2, 3, 4].forEach((v: number) => {
    seen = seen + v;
    if (v === 2) throw new Error("stop at " + v);
  });
} catch (e: any) {
  console.log(e.message, "seen", seen);
}
// ToPrimitive calls toString
const t = { toString: () => "custom!" };
console.log(`${t}`, "x" + t);
const bad = { toString: () => { throw new Error("toString threw"); } };
try {
  console.log("never" + bad);
} catch (e: any) {
  console.log("caught:", e.message);
}
