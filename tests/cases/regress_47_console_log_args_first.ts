// Bug: console.log prints one argument then evaluates the next; if an argument throws while being evaluated, the previous ones have already been printed.
class Box {
  constructor() {}
  get v(): number { throw new Error("getter boom"); }
  get w(): number { console.log("reading w"); return 5; }
}
function fail(): string { throw new Error("call boom"); }
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }
try { console.log("v", new Box().v); } catch (e) { console.log("caught " + msg(e)); }
try { console.log("a", "b", fail(), "c"); } catch (e) { console.log("caught " + msg(e)); }
try { console.log("x" + fail()); } catch (e) { console.log("caught " + msg(e)); }
const box = new Box();
console.log("w is", box.w, "and again", box.w);
// Reading a getter in concatenation: also in order.
let n = 0;
class Seq { get next(): number { n += 1; return n; } }
const seq = new Seq();
console.log("s" + seq.next + "-" + seq.next + "-" + n);
console.log(seq.next - seq.next, seq.next * 10 + seq.next);
