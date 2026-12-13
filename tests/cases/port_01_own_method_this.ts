class Base {
  tag: string = "base";
  constructor(opts?: { read?: (this: Base, n: number) => void }) {
    if (opts && typeof opts.read === "function") this._read = opts.read;
  }
  _read(n: number): void { throw new Error("not impl"); }
  go(): void { try { this._read(3); } catch (e) { console.log("err", (e as Error).message); } }
}
class A extends Base {
  _read(n: number): void { console.log("A read", n, this.tag); }
}
new Base().go();
new A().go();
new Base({ read(n) { console.log("opt read", n, this.tag); } }).go();
