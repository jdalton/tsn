export {};
// "x is not a function" names the call's source text: on the location's line, after non-ASCII text, over several lines
const o: any = { a: { b: 1 }, "é": { f: 2 }, list: [1] };
function t(f: () => void): void {
  try { f(); } catch (e) { console.log((e as Error).message); }
}
t(() => o.a.b());
t(() => o.a.b(o.a.b()));
t(() => { const s = "日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語日本語"; o.a.b(s); });
t(() => o.é.f());
t(() => o["a"].b());
t(() => o.list[0]());
t(() => o
  .a
  .b());
t(() => (o.a).b());
t(() => o.a.missing.deep.x());
t(() => new o.a.b());
t(() => { o.a.c(); o.a.c(); });
function run(cb: any): void { cb(1); }
t(() => run(3));
t(() => [1, 2].map(o.a.zz));
