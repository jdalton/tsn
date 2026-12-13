// Bug: side-by-side subexpressions (segments of concatenation, arguments of a call, parameters of console.log, ...) are not evaluated left to right.
let counter = 0;
function bump(): number { counter += 1; return counter; }
function tag(s: string): string { console.log("eval " + s); return s; }
function num(label: string, v: number): number { console.log("eval " + label); return v; }
function two(a: number, b: number): string { return a + "," + b; }
function three(a: string, b: number, c: string): string { return a + b + c; }

// 1. String concatenation.
console.log("a" + bump() + "b" + bump() + "c" + counter);
console.log(bump() + bump() * 10 + counter * 100);
console.log(`t${bump()}-${bump()}-${counter}`);
// 2. Arithmetic and comparison.
console.log(num("l", 1) - num("r", 2), num("x", 3) < num("y", 4), num("p", 2) ** num("q", 3));
// 3. Call arguments.
console.log(two(bump(), bump()));
console.log(three(tag("A"), bump(), tag("C")));
console.log(two(counter, bump()), two(bump(), counter));
// 4. console.log arguments: evaluate them all first, then print.
function g(): number { console.log("inner"); return 1; }
console.log("a", g());
console.log("x", bump(), "y", g(), counter);
// 5. Method calls: the receiver before the arguments.
class Acc {
  total = 0;
  log: string[] = [];
  add(a: number, b: number): Acc { this.total += a * 10 + b; this.log.push(a + ":" + b); return this; }
  static make(a: string, b: string): string { return a + b; }
  pair(a: number, b: number): string { return a + "/" + b; }
}
let cur = new Acc();
function swap(): Acc { console.log("swap"); cur = new Acc(); return cur; }
const first = cur;
cur.add(1, 2).add(bump(), bump());
console.log(first.total, first.log.join(" "));
console.log(cur.pair(swap().total, bump()), cur === first);
console.log(Acc.make(tag("s1"), tag("s2")));
// 6. Arguments of new.
class Pt { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } }
const pt = new Pt(bump(), bump());
console.log(pt.x < pt.y);
// 7. Arguments of built-in methods.
const xs: number[] = [];
xs.push(bump(), bump(), xs.length);
console.log(xs.length, xs[2], xs[0] < xs[1]);
const text = "abcdefghij";
let pos = 0;
function next(): number { pos += 2; return pos; }
console.log(text.slice(next(), next()), text.substring(next(), pos), text.padEnd(next() + 4, tag("*")));
console.log(Math.max(num("m1", 1), num("m2", 2)), Math.pow(num("b", 2), num("e", 5)));
const mp = new Map<string, number>();
mp.set(tag("k1"), bump());
mp.set("k" + bump(), bump());
console.log(mp.size, mp.has("k1"));
// 8. Indexing: the object before the index.
const grid: number[][] = [[1, 2], [3, 4]];
let row = 0;
function nextRow(): number { row += 1; return 0; }
console.log(grid[row][nextRow()], grid[row][nextRow() + 1]);
function pickArr(): number[] { console.log("pickArr"); return grid[1]; }
function pickIdx(): number { console.log("pickIdx"); return 1; }
console.log(pickArr()[pickIdx()]);
// 9. Items in object and array literals.
const o = { a: bump(), b: bump(), c: counter };
console.log(o.a < o.b, o.b === o.c);
const arr = [bump(), bump(), counter];
console.log(arr[0] < arr[1], arr[1] === arr[2]);
// 10. The function value being called before the arguments.
let handler = (a: number): string => "old" + a;
function replaceHandler(): number { handler = (a: number): string => "new" + a; return 7; }
console.log(handler(replaceHandler()));
// 11. Calls sandwiched in ternary and logical operations.
console.log((bump() > 0 ? tag("yes") : tag("no")) + bump() + (counter > 0 && tag("and") !== ""));
// 12. Nesting.
console.log(two(bump() + bump(), bump()) + two(bump(), bump() - bump()));
console.log("done " + counter);
