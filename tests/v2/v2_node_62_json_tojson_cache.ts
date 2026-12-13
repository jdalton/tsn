// JSON.stringify's fast paths (rt/tsn2_json.h, REPORT-v2str2 §3c; the `toJSON` cases were written for a table of classes known to
// have none while the prototype epoch stays): the same shapes before and after a toJSON appears on their prototype, as an own
// key, through a getter, on a class, on Object.prototype; dictionary-mode objects; proxies; Date; arrays; many shapes (more
// than the 64 slots). Plain objects read by their class (keys and slots): non-enumerable keys, symbols, getters, index keys,
// objects changed by a toJSON / replacer / getter while they are serialized. Integers written directly; quoting 16 bytes /
// 8 units a step (escapes at every offset, two-byte text, lone surrogates and pairs across a step's end).
const out: string[] = [];
const p = (s: string): void => { out.push(s); };
const mk = (i: number): Record<string, unknown> => ({ a: i, b: "x" + i, c: [i, { d: i }] });
p(JSON.stringify([mk(1), mk(2)]));
// a toJSON on a prototype that objects of a seen class inherit
class Pt { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } }
const pts = [new Pt(1, 2), new Pt(3, 4)];
p(JSON.stringify(pts));
(Pt.prototype as any).toJSON = function (this: Pt, k: string) { return "Pt(" + this.x + "," + this.y + ")@" + k; };
p(JSON.stringify(pts));
p(JSON.stringify({ q: pts[0] }));
delete (Pt.prototype as any).toJSON;
p(JSON.stringify(pts));
// an own toJSON added to an object of a seen shape, then removed
const o1 = mk(5), o2 = mk(6);
p(JSON.stringify([o1, o2]));
(o1 as any).toJSON = () => "own";
p(JSON.stringify([o1, o2]));
delete (o1 as any).toJSON;
p(JSON.stringify([o1, o2]));
// a getter for toJSON
const g = { v: 1, get toJSON() { return () => ({ fromGetter: this.v }); } };
p(JSON.stringify([g, g]));
// a non-function toJSON is ignored
p(JSON.stringify({ toJSON: 5, z: 1 }));
// a class with toJSON, and its subclass
class T { n = 1; toJSON() { return { t: this.n }; } }
class U extends T { m = 2; }
p(JSON.stringify([new T(), new U(), new T()]));
// Date, arrays, nested arrays
p(JSON.stringify([new Date(0), [1, [2, [3]]], { d: new Date(86400000) }]));
// Object.prototype.toJSON appears, then goes
const plain = [{ a: 1 }, { a: 2 }];
p(JSON.stringify(plain));
(Object.prototype as any).toJSON = function (this: any) { return "OP"; };
p(JSON.stringify(plain));
p(JSON.stringify({ a: [1] }));
delete (Object.prototype as any).toJSON;
p(JSON.stringify(plain));
// Array.prototype.toJSON
(Array.prototype as any).toJSON = function (this: unknown[]) { return "len" + this.length; };
p(JSON.stringify({ x: [1, 2, 3] }));
delete (Array.prototype as any).toJSON;
p(JSON.stringify({ x: [1, 2, 3] }));
// dictionary-mode objects (many keys deleted), then a toJSON added to one
const dict: Record<string, unknown> = {};
for (let i = 0; i < 200; i++) dict["k" + i] = i;
for (let i = 0; i < 195; i++) delete dict["k" + i];
p(JSON.stringify(dict));
dict.toJSON = () => "dict";
p(JSON.stringify([dict]));
delete dict.toJSON;
p(JSON.stringify([dict]));
// a proxy whose get trap answers toJSON
const px = new Proxy({ a: 1 }, { get(t, k) { return k === "toJSON" ? () => "proxied" : (t as any)[k]; } });
p(JSON.stringify([px, { a: 1 }]));
// an object made with a null prototype, and one whose prototype changes
const np = Object.create(null); np.a = 1;
p(JSON.stringify([np]));
const sp = { a: 1 };
p(JSON.stringify(sp));
Object.setPrototypeOf(sp, { toJSON() { return "swapped"; } });
p(JSON.stringify(sp));
// many shapes, twice (slot collisions), with a toJSON on every 7th
let h = 0;
for (let r = 0; r < 2; r++) {
  const arr: unknown[] = [];
  for (let i = 0; i < 300; i++) {
    const o: Record<string, unknown> = {};
    for (let j = 0; j <= i % 23; j++) o["f" + ((i * 7 + j) % 41)] = j;
    if (i % 7 === 0) o.toJSON = () => i;
    arr.push(o);
  }
  const s = JSON.stringify(arr);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  p("shapes " + r + " " + s.length + " " + h);
}
// plain objects by their class
const ne: Record<string, unknown> = { a: 1, b: 2, c: 3 };
Object.defineProperty(ne, "b", { enumerable: false });
(ne as any)[Symbol("s")] = 4;
p(JSON.stringify([ne, { a: 1, b: 2, c: 3 }]));
const ge = { a: 1, get b() { return this.a + 1; }, c: 3 };
p(JSON.stringify(ge));
p(JSON.stringify({ b: 1, 2: "two", a: 3, 1: "one" }));
class K { #priv = 1; x = 1; y = "y"; get z() { return this.#priv; } }
p(JSON.stringify([new K(), new K()]));
// a child's toJSON deletes a later key of its parent, adds one, changes an earlier one
const par: Record<string, unknown> = { first: 1, kid: null, later: "L", last: "Z" };
par.kid = { toJSON() { delete par.later; par.added = "A"; par.first = 99; return "kid"; } };
p(JSON.stringify(par));
const par2: Record<string, unknown> = { a: 1, kid: null, b: 2 };
par2.kid = { toJSON() { Object.defineProperty(par2, "b", { get() { return "got"; }, enumerable: true, configurable: true }); return 0; } };
p(JSON.stringify(par2));
// a getter that changes its object's class while it is serialized
const gcls: Record<string, unknown> = { a: 1 };
Object.defineProperty(gcls, "g", { enumerable: true, get() { delete gcls.z; gcls.extra = 5; return "g"; } });
gcls.z = "zz";
p(JSON.stringify(gcls));
// a replacer that changes the holder
const rh: Record<string, unknown> = { a: 1, b: 2, c: 3 };
p(JSON.stringify(rh, function (this: any, k: string, v: unknown) { if (k === "a") delete this.c; return v; }));
p(JSON.stringify({ a: 1, b: [1, { c: 2 }] }, ["a", "b", "c"]));
p(JSON.stringify({ a: 1, b: { c: [1, 2] } }, null, 2));
p(JSON.stringify(Object.assign(Object.create({ inherited: 1 }), { own: 2 })));
// integers and other numbers
p(JSON.stringify([0, -0, 1, -1, 7, 10, 99, 100, -123456789, 2147483647, 2147483648, -2147483649, 999999999999999, 1e15, -1e15,
  9007199254740991, 9007199254740993, 1e20, 1e21, 1.5, -0.25, 1e-7, 123.456, NaN, Infinity, -Infinity, Number.MAX_VALUE, Number.MIN_VALUE]));
p(JSON.stringify({ n: -0, m: 1e300, k: 4294967295, j: 4294967296 }));
// quoting: an escape at every offset around the 16-byte / 8-unit steps, one-byte and two-byte text
const escs = ['"', "\\", "\n", "\t", "\u0001", "\u001f", "\b", "\f", "\r", "\u007f", "\u0080", "\u00ff", "\u2028"];
let qh = 0, ql = 0;
for (const base of ["abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGH", "日本語テキストabcdefghijklmnopqrstuvwxyz0123456789"]) {
  for (const e of escs) for (let at = 0; at < 40; at++) {
    const s = base.slice(0, at) + e + base.slice(at);
    const j = JSON.stringify(s); ql += j.length;
    for (let i = 0; i < j.length; i++) qh = (qh * 31 + j.charCodeAt(i)) | 0;
  }
  for (let at = 0; at < 24; at++) {
    for (const sur of ["\ud83d\ude00", "\ud83d", "\ude00", "\udbff\udfff", "\ude00\ud83d"]) {
      const s = base.slice(0, at) + sur + base.slice(at, at + 20);
      const j = JSON.stringify(s); ql += j.length;
      for (let i = 0; i < j.length; i++) qh = (qh * 31 + j.charCodeAt(i)) | 0;
    }
  }
}
p("quote " + ql + " " + qh);
p(JSON.stringify(["", "a", "é", "日", "\ud800", "x".repeat(33), "\u0000".repeat(17), '"'.repeat(16)]));
p(JSON.stringify({ ["k\"ey\n"]: 1, ["日本"]: 2, ["\ud800"]: 3 }));
const long1 = "y".repeat(100000) + "\n" + "z".repeat(50);
const long2 = "日".repeat(50000) + "\ud83d" + "\t" + "a".repeat(17);
p(JSON.stringify(long1).length + " " + JSON.stringify(long1).slice(99995, 100010) + " " + JSON.stringify(long2).length + " " + JSON.stringify(long2).slice(49995, 50020));
p(JSON.stringify([long1.slice(99990, 100003), long2.slice(49990, 50003)]));
console.log(out.join("\n"));
