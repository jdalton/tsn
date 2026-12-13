// Writing a property through an interface (a class whose value is an object literal, a class produced from writes): x.n = ..., x.n += ..., x.n++
interface C {
  n: number;
  s: string;
  inc(): number;
}
class K implements C {
  n = 10;
  s = "k";
  inc() {
    return ++this.n;
  }
}
function mk(): C {
  return { n: 1, s: "lit", inc: () => 5 };
}
const xs: C[] = [mk(), new K()];
for (const c of xs) {
  c.n = 4;
  c.n += 2;
  c.n++;
  ++c.n;
  c.s += "!";
  console.log(c.n, c.s, c.inc(), c.n);
}
