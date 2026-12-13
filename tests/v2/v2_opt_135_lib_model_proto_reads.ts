// The Array.prototype method model (predict_lib.rs `may_write_array_proto`) stays on when the program only reads
// prototypes: Object.getPrototypeOf compared or handed to Object.create, `super.m()` in a subclass of a built-in, a
// subclass of Array, Array.from of an array, a class prototype given a property no array reads (a plain key, Symbol.toStringTag). Callbacks of
// arr.map / filter / forEach / reduce then run with the arrays' own elements; every value must be what Node prints.
export {};
const out: string[] = [];

class Pt {
  constructor(public x: number, public y: number) {}
  add(o: Pt): Pt { return new Pt(this.x + o.x, this.y + o.y); }
  toString(): string { return `(${this.x},${this.y})`; }
}
Object.defineProperty(Pt.prototype, 'KIND', { value: 'point', writable: false, enumerable: false, configurable: false });
Object.defineProperty(Pt.prototype, Symbol.toStringTag, { value: 'Pt', configurable: true });

function plain(v: unknown): boolean {
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}
class Hash {
  n = 0;
  clone(): Hash {
    const c: Hash = Object.create(Object.getPrototypeOf(this), {});
    c.n = this.n + 1;
    return c;
  }
}
class Stamp extends Date {
  toISOString(): string { return 'T' + super.toISOString().slice(0, 4); }
}
class Stack<T> extends Array<T> {
  top(): T | undefined { return this[this.length - 1]; }
}

const pts = [new Pt(1, 2), new Pt(3, 4), new Pt(5, 6)];
const moved = pts.map((p, i) => p.add(new Pt(i, i)));
const sum = moved.reduce((a, p) => a.add(p), new Pt(0, 0));
const big = moved.filter((p) => p.x > 2).map(String);
out.push(moved.join(' '), String(sum), big.join(','), (pts[0] as any).KIND, Object.prototype.toString.call(pts[0]));
out.push(String(plain({})), String(plain(pts[0])), String(plain(Object.create(null))));
const h = new Hash().clone().clone();
out.push(String(h.n), String(h instanceof Hash));
out.push(new Stamp(Date.UTC(2024, 0, 2)).toISOString());
const st = new Stack<number>();
st.push(3, 4);
out.push(String(st.top()), String(st.length), String(Array.isArray(st)), String(st instanceof Stack));
let seen = 0;
[[1, 2], [3]].forEach((a) => a.forEach((x) => (seen += x)));
out.push(String(seen));

// Array.from of the program's arrays: a new array of the same elements (holes read as undefined)
const copy = Array.from(pts);
copy.push(new Pt(9, 9));
const holes: Pt[] = [];
holes[2] = new Pt(7, 7);
const filled = Array.from(holes);
out.push(copy.map(String).join(' '), String(pts.length), String(filled.length), filled.map((p) => (p ? String(p) : 'u')).join(' '));
const later: Pt[] = [];
const snap = Array.from(later);
later.push(new Pt(1, 1));
out.push(String(snap.length), String(Array.from(later)[0]), String(copy[0] === pts[0]));

console.log(out.join('\n'));
