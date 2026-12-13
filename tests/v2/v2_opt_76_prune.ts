export {};
// Branch pruning in the solve: a branch whose condition is always undefined / null (or always an object) enters one side
// only, so what the other side would compute (here: a Top string from an unknown call) does not reach the code after it.
// Also: a branch the facts cannot decide stays two-way, `==` against null, `!==` undefined, `!`, and a decided branch in a
// loop and in a callee called with different arguments later.
function format(text: string, range?: { offset: number; length: number }, tag?: string | null): number {
  let s = text;
  if (range) s = text.substring(range.offset, range.offset + range.length);
  let n = 0;
  for (let i = 0; i < s.length; i++) n += s.charCodeAt(i);
  if (tag == null) n += 1;
  if (tag !== undefined) n += 2;
  if (!range) n += 4;
  return n;
}
let total = 0;
for (let k = 0; k < 50; k++) total += format("hello world " + k);
console.log(total);
// a callee first reached with only undefined, then with an object: both sides must be evaluated in the end
function pick(o: { v: number } | undefined, d: number): number {
  if (o === undefined) return d;
  return o.v * 2;
}
let acc = 0;
for (let k = 0; k < 10; k++) acc += pick(undefined, k);
const objs = [{ v: 3 }, { v: 5 }];
for (const o of objs) acc += pick(o, 0);
console.log(acc);
// an object is truthy; null is falsy
const box: { x: number } | null = Math.random() < 2 ? { x: 7 } : null;
console.log(box ? box.x : -1);
let nn: { x: number } | null = null;
for (let k = 0; k < 3; k++) if (nn) console.log("never"); else nn = k > 1 ? { x: k } : null;
console.log(nn ? nn.x : "none");
// a value that is either: both sides run
function either(x: unknown): string {
  if (x) return "t";
  return "f";
}
console.log(either(0), either(1), either(""), either("a"), either(null), either({}));
// exception edges of an undecided block still count
function thrower(o?: { f(): number }): number {
  try {
    if (o) return o.f();
    throw new Error("no o");
  } catch (e) {
    return (e as Error).message.length;
  }
}
console.log(thrower(), thrower({ f: () => 9 }));
