// A `var x;` without an initializer stores nothing where it stands: the binding is undefined from the start of its
// function and keeps whatever was assigned before the declaration statement ran (d3-array quantile, d3-format
// formatSpecifier, d3-hierarchy pack, topojson-client: `if (!(n = values.length)) return; ... var n, i = ...`).
function spec(s: string): string {
  if (!(m = /a(b)/.exec(s))) throw new Error("no");
  var m: any;
  return m[1];
}
console.log(spec("ab"));

function quantile(values: number[], p: number): number | undefined {
  if (!(n = values.length)) return;
  if ((p = +p) <= 0 || n < 2) return +values[0];
  if (p >= 1) return +values[n - 1];
  var n: number,
    i = (n - 1) * p,
    i0 = Math.floor(i),
    v0 = +values[i0],
    v1 = +values[i0 + 1];
  return v0 + (v1 - v0) * (i - i0);
}
console.log(quantile([1, 2, 3, 4, 10], 0.5), quantile([1, 2, 3, 4, 10], 0.9), quantile([], 0.5), quantile([7], 0.3));

// inside a block that is entered after the assignment (d3-hierarchy pack)
function pack(node: any): number {
  var children: any;
  if ((kids = node.children)) {
    var kids: any, i: number, n = kids.length, s = 0;
    for (i = 0; i < n; i++) s += pack(kids[i]);
    return s;
  }
  return node.v;
}
console.log(pack({ children: [{ v: 1 }, { children: [{ v: 2 }, { v: 3 }] }] }));

// a loop body: the declaration runs every iteration and must not reset the variable
function loop(): string {
  let out = "";
  for (let i = 0; i < 4; i++) {
    var acc: any;
    if (acc === undefined) acc = 100;
    acc += i;
    out += acc + ",";
    var last: any;
    out += (last === undefined ? "u" : last) + ";";
    last = i;
  }
  return out;
}
console.log(loop());

// captured by a closure (a cell)
function captured(): string {
  c = "set";
  const f = () => c;
  var c: any;
  const a = f();
  var c: any;
  return a + "/" + f();
}
console.log(captured());

// read before anything was stored: undefined, with and without a later initializer
function early(): string {
  const a = typeof x, b = typeof y;
  var x: any;
  var y: any = 3;
  return a + " " + b + " " + x + " " + y;
}
console.log(early());

// redeclaring a parameter keeps the argument; a second bare `var` after an initialized one keeps the value
function redecl(p: any): string {
  var p: any;
  var q: any = 5;
  var q: any;
  return p + " " + q;
}
console.log(redecl("arg"));

// for head, switch case, try / catch, labeled block
function shapes(k: number): string {
  t = "T"; sw = "S"; lb = "L"; fh = "F";
  for (var fh: any, j = 0; j < 1; j++) {}
  switch (k) {
    case 1:
      var sw: any;
      break;
    default:
      var sw: any;
  }
  try {
    var t: any;
    throw 1;
  } catch (e) {
    var t: any;
  }
  blk: {
    var lb: any;
    break blk;
  }
  return fh + sw + t + lb;
}
console.log(shapes(1), shapes(2));

// generators and async functions keep their variables in a frame
function* gen(): Generator<any> {
  g = 1;
  yield g;
  var g: any;
  yield g;
  g = 2;
  var g: any;
  yield g;
}
console.log([...gen()].join(","));
async function asy(): Promise<string> {
  a = "before";
  await null;
  var a: any;
  await null;
  return a;
}
asy().then((v) => console.log(v));

// module level
topv = "module";
var topv: any;
console.log(topv);
var top2: any;
console.log(top2);
{
  var inner: any = 1;
  var inner: any;
  console.log(inner);
}

// methods, accessors, constructors, static blocks
class K {
  v: any;
  static s: any;
  constructor() {
    c = "ctor";
    var c: any;
    this.v = c;
  }
  m(): any {
    r = "method";
    var r: any;
    return r;
  }
  get g(): any {
    r = "getter";
    var r: any;
    return r;
  }
  static {
    z = "static";
    var z: any;
    K.s = z;
  }
}
const k = new K();
console.log(k.v, k.m(), k.g, K.s);
const arrow = () => {
  w = "arrow";
  var w: any;
  return w;
};
console.log(arrow());
