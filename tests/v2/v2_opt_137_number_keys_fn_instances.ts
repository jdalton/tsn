// Constructor-function instances used as digit arrays (`this[i]`, `r[i] = this[i]`, then `r.t = ...`): a read at a number
// key gives what number-named keys hold (predict_ro.rs `num_read`, also up F.prototype), a data store of a new key on a
// site leaked by such reads does not make it escape (`unseal_store`), a field holding a stored unknown value is no unknown
// getter (`fsite_get`), number methods (`n.toString(16)`, toFixed) give strings (`number_method`), an escaped closure's
// captured slot keeps its value, and a captured function called through its slot is a direct call for the read-only
// summaries. Number-named keys ("1.5", "NaN", "-1", constant "0") and `__proto__` stores must read back as in Node.
export {};
const out: string[] = [];

function Big(this: any, s?: string) {
  this.t = 0;
  this.s = 0;
  if (s != null) this.fromHex(s);
}
const P: any = (Big as any).prototype;
P.DB = 8;
P.fromHex = function (this: any, s: string) {
  this.t = 0;
  for (let i = s.length - 2; i >= -1; i -= 2) this[this.t++] = parseInt(s.slice(Math.max(i, 0), i + 2), 16);
  this.clamp();
};
P.clamp = function (this: any) {
  while (this.t > 0 && this[this.t - 1] == 0) --this.t;
};
P.copyTo = function (this: any, r: any) {
  for (let i = this.t - 1; i >= 0; --i) r[i] = this[i];
  r.t = this.t;
  r.s = this.s;
};
P.addTo = function (this: any, a: any, r: any) {
  let c = 0;
  const n = Math.max(this.t, a.t);
  for (let i = 0; i < n; i++) {
    c += (i < this.t ? this[i] : 0) + (i < a.t ? a[i] : 0);
    r[i] = c & 0xff;
    c >>= 8;
  }
  r.t = n;
  if (c) r[r.t++] = c;
};
P.toHex = function (this: any) {
  let s = '';
  for (let i = this.t - 1; i >= 0; --i) s += (this[i] + 0x100).toString(16).slice(1);
  return s || '0';
};
P[0] = 'proto-zero'; // (a number-named key up the chain: read when an instance lacks it)

function nb(): any { return new (Big as any)(); }
const a = new (Big as any)('ff01'), b = new (Big as any)('1ff');
const r = nb();
a.addTo(b, r);
out.push('sum ' + r.toHex() + ' t=' + r.t);
const c = nb();
r.copyTo(c);
out.push('copy ' + c.toHex() + ' ' + (c.t === r.t));
const z = nb();
out.push('empty[0] ' + z[0] + ' [5] ' + z[5]);
for (let k = 0; k < 3; k++) out.push('num ' + (k * 1.5).toFixed(2) + ' ' + (255 - k).toString(2) + ' ' + (1e21 * (k + 1)).toString(36).length);

// number-named keys on a literal, then any-key reads
const o: any = { x: 1 };
o['1.5'] = 'f';
o[-1] = 'm';
o[NaN] = 'n';
o['0'] = 'z';
const ks = [1.5, -1, NaN, 0, 2];
for (const k of ks) out.push('o[' + k + '] ' + o[k]);
const q: any = { v: 3 };
q.__proto__ = { 7: 'seven', get 8() { return 'eight:' + this.v; } };
out.push('proto ' + q[7] + ' ' + q[8]);

// a class instance captured by a callback handed to unknown code
class Store {
  m: Record<string, number> = {};
  constructor(ks: string[]) { ks.forEach((k, i) => { this.m[k] = i; }); }
  get(k: string) { return this.m[k]; }
}
class User {
  st: Store;
  constructor(ks: string[]) { this.st = new Store(ks); }
  look(xs: string[]) { return xs.map((x) => this.st.get(x) ?? -1); }
}
const u = new User(['a', 'b', 'c']);
const anyArr: any = JSON.parse('["c","q","a"]');
out.push('look ' + u.look(anyArr).join(','));

// a captured function called through its slot
function outer(cfg: { w: number; h: number }) {
  function area(p: { w: number; h: number }) { return p.w * p.h; }
  return (k: number) => area(cfg) * k;
}
const f = outer({ w: 3, h: 4 });
out.push('area ' + f(2) + ' ' + [1, 2].map(f).join(','));
console.log(out.join('\n'));
