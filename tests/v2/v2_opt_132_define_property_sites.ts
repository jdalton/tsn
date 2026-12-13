// Object.defineProperty with a literal data descriptor on objects the solve follows (predict_defprop.rs, docs/design-v2-ir.md
// §3.5): the target and the descriptor do not escape, the value is the property's. Every value must be what Node prints:
// attributes (non-writable, non-enumerable), a redefinition without `value` keeps the old one, a frozen instance, an
// own property shadowing a prototype method, a descriptor that is no literal, an inherited `get` that makes it an
// accessor, and a key defined on a class instance after its fields.
'use strict';
export {};
const out: string[] = [];

class Fld {
  readonly order: number;
  readonly bits: number;
  constructor(order: number, opts: { sqrt?: (x: number) => number; bits?: number } = {}) {
    if (typeof opts.sqrt === 'function') Object.defineProperty(this, 'sqrt', { value: opts.sqrt, enumerable: true });
    this.order = order;
    this.bits = opts.bits ?? 8;
    Object.freeze(this);
  }
  sqrt(x: number): number { return Math.floor(Math.sqrt(x)) % this.order; }
  mul(a: number, b: number): number { return (a * b) % this.order; }
}
const own = (x: number) => -x;
const fs = [new Fld(7), new Fld(11, { sqrt: own }), new Fld(13, { bits: 4 }), new Fld(17, { sqrt: own, bits: 5 })];
out.push(fs.map((f) => `${f.mul(5, 6)}/${f.sqrt(50)}/${f.bits}/${Object.keys(f).join('+')}`).join(' '));
out.push(String(Object.isFrozen(fs[1])), String(Object.getOwnPropertyDescriptor(fs[1], 'sqrt')!.writable));
try { (fs[1] as any).sqrt = null; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }

// plain literals: attributes
const o: { a: number; b?: { n: number } } = { a: 1 };
const inner = { n: 5 };
Object.defineProperty(o, 'b', { value: inner });
inner.n = 6;
out.push(JSON.stringify(o), String(o.b!.n), Object.keys(o).join(','), String(Object.getOwnPropertyDescriptor(o, 'b')!.configurable));
try { o.b = { n: 0 }; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }
Object.defineProperty(o, 'a', { writable: false }); // no value: keeps 1
out.push(String(o.a));
try { o.a = 2; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }
const r = Object.defineProperty({ z: 0 }, 'y', { value: [1, 2], enumerable: true, writable: true, configurable: true });
(r as any).y.push(3);
out.push(JSON.stringify(r));

// a descriptor that is not a literal of the program, or several descriptors
const descs = [{ value: 'p' }, { value: 'q', enumerable: true }];
const t1 = {} as any;
for (const [i, d] of descs.entries()) Object.defineProperty(t1, 'k' + i, d);
out.push(JSON.stringify(t1), Object.getOwnPropertyNames(t1).join(','));
const viaJson = JSON.parse('{"value": 42, "enumerable": true}');
const t2 = {} as any;
Object.defineProperty(t2, 'j', viaJson);
out.push(JSON.stringify(t2));

// an inherited `get` makes the literal an accessor descriptor
let calls = 0;
Object.defineProperty(Object.prototype, 'get', {
  value: function () { calls++; return 'from-get'; },
  configurable: true,
  writable: true,
});
const t3 = {} as any;
try {
  Object.defineProperty(t3, 'g', { enumerable: true });
  out.push(String(t3.g), String(calls));
} catch (e) {
  out.push((e as Error).constructor.name);
}
delete (Object.prototype as any).get;

// a key defined on an instance after construction
class Pt { x = 1; y = 2; sum() { return this.x + this.y; } }
const pts = [new Pt(), new Pt(), new Pt()];
Object.defineProperty(pts[1], 'x', { value: 10 });
Object.defineProperty(pts[2], 'w', { value: 100, enumerable: true });
out.push(pts.map((p) => `${p.sum()}:${Object.keys(p).join('')}`).join(' '));
try { pts[1].x = 3; out.push('no throw'); } catch (e) { out.push((e as Error).constructor.name); }

console.log(out.join('\n'));
