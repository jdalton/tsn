// Object.create(Object.getPrototypeOf(this), {}): an empty instance of the same class, with fields written one by one afterwards (@noble/hashes's _cloneInto)
// An object field that was not written reads as undefined; reading an unwritten number/string/boolean field is not supported yet (see docs/bugs.md)
class Inner {
  n = 0;
  add(k: number): this { this.n += k; return this; }
  _cloneInto(to?: Inner): Inner { to ||= new Inner(); to.n = this.n; return to; }
}
class Mac {
  inner: Inner;
  label: string;
  count: number;
  constructor(label: string) { this.inner = new Inner(); this.label = label; this.count = 1; }
  _cloneInto(to?: Mac): Mac {
    to ||= Object.create(Object.getPrototypeOf(this), {});
    const { inner, label, count } = this;
    to = to as this;
    to.label = label + '+';
    to.count = count + 1;
    to.inner = inner._cloneInto(to.inner);
    return to;
  }
  clone(): Mac { return this._cloneInto(); }
  show(): string { return `${this.label}:${this.count}:${this.inner.n}`; }
}
class SubMac extends Mac {
  extra: Inner | undefined = new Inner();
  show(): string { return 'sub ' + super.show() + ' ' + (this.extra === undefined); }
}
const a = new Mac('a');
a.inner.add(5);
const b = a.clone();
b.inner.add(1);
console.log(a.show(), b.show(), b instanceof Mac);
const s = new SubMac('s');
const t = s.clone();
console.log(t.show(), t instanceof SubMac);
