// Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this)): copy one by the runtime class (yaml's NodeBase.clone)
abstract class NodeBase {
  range?: [number, number];
  comment?: string;
  clone(): NodeBase {
    const copy: NodeBase = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (this.range) copy.range = [this.range[0], this.range[1]];
    return copy;
  }
  abstract show(): string;
}
class Scalar extends NodeBase {
  value: number;
  constructor(v: number) { super(); this.value = v; }
  show() { return "S" + this.value + (this.comment ?? ""); }
}
class Seq extends NodeBase {
  items: NodeBase[] = [];
  show() { return "[" + this.items.map(i => i.show()).join(",") + "]"; }
}
const s = new Scalar(3);
s.range = [0, 1];
s.comment = "#";
const s2 = s.clone() as Scalar;
s2.value = 4;
s2.range![0] = 9;
console.log(s.show(), s2.show(), s.range[0], s2 instanceof Scalar, s2 instanceof Seq);
const q = new Seq();
q.items.push(s, s2);
const q2 = q.clone() as Seq;
q2.items.push(new Scalar(7));
console.log(q.show(), q2.show(), q2.range === undefined);
