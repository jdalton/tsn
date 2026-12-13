// A getter found on the prototype chain, read many times at one site: the read must
// follow every change of the receiver, the prototype and the chain.
class Chan {
  subs: unknown[] | undefined = undefined;
  n = 0;
  get has(): boolean { this.n++; return this.subs !== undefined; }
  get self(): Chan { return this; }
  get fn(): (x: number) => number { return (x) => x + this.n; }
}
class Sub extends Chan { extra = 1; }
class Sub2 extends Sub { get has(): boolean { return true; } }

function read(o: any): unknown { return o.has; }           // one site, many receivers
function count(o: any, k: number): number { let c = 0; for (let i = 0; i < k; i++) if (o.has) c++; return c; }

const a = new Chan(), b = new Sub(), c = new Sub2();
console.log(count(a, 1000), a.n, count(b, 10), b.n, count(c, 10), c.n);
a.subs = [];
console.log(count(a, 5), a.n, read(a), read(b), read(c), read({ has: "own" }), read({}), read(Object.create(a)));
console.log(a.self === a, (a as any).fn(1), ((o: any) => o.fn(2))(b), ((o: any) => o.self.self.n)(a));

// the receiver gets an own property of that name: its class changes
const d: any = new Chan();
console.log(read(d), d.n);
Object.defineProperty(d, "has", { value: "shadow", configurable: true });
console.log(read(d), d.n);
delete d.has;
console.log(read(d), d.n);

// the prototype's getter is replaced, turned into a value, deleted, restored
const proto: any = Chan.prototype;
const orig = Object.getOwnPropertyDescriptor(proto, "has")!;
const e: any = new Chan();
const seen: unknown[] = [];
for (let i = 0; i < 8; i++) {
  if (i === 2) Object.defineProperty(proto, "has", { get() { return "second:" + this.n; }, configurable: true });
  if (i === 4) Object.defineProperty(proto, "has", { value: "data", writable: true, configurable: true });
  if (i === 5) proto.has = "written";
  if (i === 6) delete proto.has;
  if (i === 7) Object.defineProperty(proto, "has", orig);
  seen.push(read(e));
}
console.log(seen.join(" "), e.n);

// the chain changes
const f: any = new Sub();
console.log(read(f));
Object.setPrototypeOf(f, { get has() { return "other chain"; } });
console.log(read(f));
Object.setPrototypeOf(Sub.prototype, { get has() { return "under Sub"; } });
console.log(read(new Sub()), read(new Sub2()), read(new Chan()));

// a getter that throws, and one with no getter at all
class Bad { get has(): never { throw new RangeError("from getter"); } }
const bad = new Bad();
for (let i = 0; i < 3; i++) { try { read(bad); } catch (x) { console.log((x as Error).message, i); } }
const setOnly: any = Object.create({ set has(v: unknown) {} });
console.log(read(setOnly), read(setOnly));

// accessors of built-ins through the same site
console.log(read(new Map([[1, 2]])), ((o: any) => o.size)(new Map([[1, 2]])), ((o: any) => o.size)(new Set([1, 2, 3])), ((o: any) => [o.byteLength, o.length])(new Uint8Array(4)).join());
const sym = ((o: any) => o.description)(Symbol("d"));
console.log(sym, ((o: any) => o.flags + o.source)(/x/gi), ((o: any) => o.length)("str"), ((o: any) => o.length)([1, 2]));
