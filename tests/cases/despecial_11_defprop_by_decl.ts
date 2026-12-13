// Object.defineProperty recognised by declaration, not by the identifier's text: globalThis.Object.defineProperty defines the same
// non-enumerable field (dropped from JSON), the same Error name and the same own method as Object itself does.
class Node1 {
  hidden!: string;
  shown = 1;
  constructor(h: string) {
    globalThis.Object.defineProperty(this, "hidden", { value: h, writable: true, enumerable: false, configurable: true });
  }
}
const n = new Node1("secret");
console.log(n.hidden, n.shown, JSON.stringify(n));

class DecodeFail extends Error {
  constructor(msg: string) {
    super(msg);
    globalThis.Object.defineProperty(this, "name", { value: "DecodeFail", configurable: true, writable: true, enumerable: false });
  }
}
const e = new DecodeFail("bad");
console.log(e.name, e.message, e instanceof Error, String(e));

class Calc {
  twice(x: number): number { return x * 2; }
}
const c = new Calc();
globalThis.Object.defineProperty(c, "twice", { value: (x: number) => x * 3, enumerable: true });
console.log(c.twice(5), new Calc().twice(5));

const tagged = [1, 2];

console.log(globalThis.Reflect.defineProperty(tagged, "label", { value: "pair" }), tagged.length, JSON.stringify(tagged));
