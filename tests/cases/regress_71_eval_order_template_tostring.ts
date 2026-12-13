// In template strings, values that are not primitive types must call the user's toString(): each segment is evaluated left to right (previously this relied by luck on C's argument evaluation order).
const log: string[] = [];
class Tag {
  name: string;
  constructor(name: string) { this.name = name; }
  toString(): string { log.push("ts:" + this.name); return "<" + this.name + ">"; }
}
function mk(name: string): Tag { log.push("mk:" + name); return new Tag(name); }
function num(tag: string, v: number): number { log.push(tag); return v; }
const a = new Tag("a"), b = new Tag("b"), c = new Tag("c");
console.log(`${a}${b}${c}`, log.join(",")); log.length = 0;
console.log(`x${a}-${num("n1", 1)}-${b}!`, log.join(",")); log.length = 0;
console.log(`${mk("p")}${mk("q")}`, log.join(",")); log.length = 0;
console.log(`${num("n1", 1)}${a}${num("n2", 2)}${mk("z")}`, log.join(",")); log.length = 0;
let s = "abc";
const pick = (i: number): number => { log.push("i" + i); return i; };
console.log(s[pick(1)], `${s[pick(0)]}${s[pick(2)]}`, log.join(","));
