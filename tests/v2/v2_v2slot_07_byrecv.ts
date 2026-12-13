// Entry contracts by receiver (predict_contract.rs `touches`): a key read as a value or written on objects of no class of
// the method's chain (here a plain object's `process` / `run`) does not cost a class method of that name its contract;
// the same key read as a value from an instance (and called on another `this`), or written on an instance, still does.
class Sha {
  a = 1;
  b = 2;
  process(x: number): void {
    this.a = (this.a + x) | 0;
    this.b = (this.b ^ this.a) | 0;
  }
  run(n: number): number {
    for (let i = 0; i < n; i++) this.process(i);
    return this.a + this.b;
  }
}
class Tok {
  pos = 0;
  text = "abc";
  peek(): string {
    return this.text[this.pos % 3];
  }
  step(): number {
    let s = 0;
    for (let i = 0; i < 100; i++) {
      s += this.peek().charCodeAt(0);
      this.pos++;
    }
    return s;
  }
}
class Over {
  v = 3;
  get(): number {
    return this.v;
  }
  sum(n: number): number {
    let s = 0;
    for (let i = 0; i < n; i++) s += this.get();
    return s;
  }
}
const plain: { process: unknown; run: number } = { process: 1, run: 2 };
const p = plain.process; // `process` read as a value, from no class instance
plain.run = 5; // `run` written on no class instance
const s = new Sha();
console.log(s.run(1000), p, plain.run);
// `peek` read as a value from an instance and called with a foreign `this`: no contract for it
const t = new Tok();
const pk = t.peek;
console.log(t.step(), pk.call({ text: "xyz", pos: 1 }));
// `get` replaced on one instance: Over's callers may not assume the prototype's method
const o1 = new Over();
const o2 = new Over();
(o2 as { get: () => number }).get = () => 10;
console.log(o1.sum(100), o2.sum(100));
