// date-fns parse: subclasses of Parser<number> / Parser<string> placed in Record<string, Parser<any>>.
// When several instances of the same generic class are used interchangeably, there is only one copy of code at runtime: the whole family is generated once with a representation that fits all type arguments (any).
abstract class P<V> {
  abstract priority: number;
  abstract run(s: string): V;
}
class A extends P<number> {
  priority = 1;
  run(s: string) { return s.length; }
}
class B extends P<string> {
  priority = 2;
  run(s: string) { return s + "!"; }
}
const parsers: Record<string, P<any>> = { a: new A(), b: new B() };
function go(tokens: string[]) {
  for (const t of tokens) {
    const ch = t[0];
    const parser = parsers[ch];
    if (parser) {
      console.log(t, parser.priority, parser.run(t));
    } else {
      console.log(t, "none");
    }
  }
}
go(["abc", "-", "bb"]);

// Looking at instances of the same family under a specific type argument: the value read back is still that type
abstract class Q<V> {
  last?: V;
  abstract make(s: string): V;
  wrap(s: string): { v: V; n: number } {
    const v = this.make(s);
    this.last = v;
    return { v, n: s.length };
  }
  same(v: V): boolean { return this.last === v; }
}
class QN extends Q<number> { make(s: string) { return s.length * 2; } }
class QS extends Q<string> { make(s: string) { return s.toUpperCase(); } }
const qn = new QN();
const qs = new QS();
const all: Q<any>[] = [qn, qs];
for (const q of all) {
  const r = q.wrap("abc");
  console.log(r.v, r.n, q.last);
}
const rn = qn.wrap("hello");
console.log(rn.v + 1, qn.last! + 1, qn.same(10), qn.same(11));
const rs = qs.wrap("hey");
console.log(rs.v.length, qs.last!.toLowerCase(), qs.same("HEY"));
