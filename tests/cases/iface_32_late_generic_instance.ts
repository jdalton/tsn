// A generic class instantiation registered only at the very end (in the interface dispatch function) is not generated again: the dispatch function skips it (_HMAC<T> from @noble/hashes)
interface Hash<T> {
  update(b: number): this;
  digest(): number;
  _cloneInto(to?: T): T;
  clone(): T;
}
class Sum implements Hash<Sum> {
  s = 0;
  update(b: number): this {
    this.s += b;
    return this;
  }
  digest(): number {
    return this.s;
  }
  _cloneInto(to?: Sum): Sum {
    to ||= new Sum();
    to.s = this.s;
    return to;
  }
  clone(): Sum {
    return this._cloneInto();
  }
}
class Mac<T extends Hash<T>> implements Hash<Mac<T>> {
  inner: T;
  constructor(make: () => Hash<T>) {
    this.inner = make() as T;
  }
  update(b: number): this {
    this.inner.update(b);
    return this;
  }
  digest(): number {
    return this.inner.digest() * 2;
  }
  _cloneInto(to?: Mac<T>): Mac<T> {
    to ||= Object.create(Object.getPrototypeOf(this), {});
    to = to as this;
    to.inner = this.inner._cloneInto(to.inner);
    return to;
  }
  clone(): Mac<T> {
    return this._cloneInto();
  }
}
const mac = (make: () => Hash<any>, xs: number[]): number => {
  const m = new Mac<any>(make);
  for (const x of xs) m.update(x);
  return m.clone().update(1).digest() + m.digest();
};
const hs: Hash<any>[] = [new Sum(), new Mac<any>(() => new Sum())];
console.log(mac(() => new Sum(), [1, 2, 3]), hs.map((h) => h.update(4).digest()).join(','));
