// A parameter whose elements are only tested (predict_ro.rs ANY_T): `inner(item[i], ..)` where `inner` is always its
// default `() => {}` (a static callee: no caller passes it), an array that only has `length` read by name (ro_arr), and
// the element read becoming Top once a Top array reaches the parameter: its earlier objects go nowhere (tested_value).
// The objects passed keep working, also when the array is mutated, the callback given, or the element read is used.
function aarray<T>(item: unknown, title: string, inner: (elm: T, title: string) => void = () => {}): T[] {
  if (!Array.isArray(item)) throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
  for (let i = 0; i < item.length; i++) inner(item[i], `${title}[${i}]`);
  return item;
}
class F {
  constructor(readonly p: number) {}
  mul(a: number, b: number): number {
    return (a * b) % this.p;
  }
}
class Pt {
  constructor(readonly fp: F, readonly x: number) {}
  dbl(): Pt {
    return new Pt(this.fp, this.fp.mul(this.x, 2));
  }
}
const fp = new F(97);
const pts = [new Pt(fp, 3), new Pt(fp, 5)];
aarray(pts, "points");
const unknown: any = JSON.parse('[1, {"a": 2}, null]');
aarray(unknown, "unknown");
let acc = 0;
for (let i = 0; i < 4; i++) acc += pts[i % 2].dbl().dbl().x;
console.log(acc, fp.mul(50, 3));
let seen = "";
aarray<Pt>(pts, "named", (e, t) => (seen += t + ":" + e.x + " "));
console.log(seen.trim());
function present(item: unknown[]): number {
  let n = 0;
  for (let i = 0; i < item.length; i++) if (item[i]) n++;
  return n;
}
console.log(present(pts), present(unknown), present([0, "", null, 1]));
pts.push(new Pt(fp, 7));
aarray(pts, "more");
console.log(pts.length, pts[2].dbl().x);
try {
  aarray(5 as any, "five");
} catch (e) {
  console.log((e as Error).message);
}
