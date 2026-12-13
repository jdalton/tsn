// Bug: the left-hand side of an assignment (object, index), the old value, and the right-hand side are not evaluated in JavaScript's order.
let counter = 0;
function bump(): number { counter += 1; return counter; }
// 1. x += f(), where f modifies x: the x from before the call must be used.
let total = 10;
function addToTotal(): number { total += 100; return 1; }
total += addToTotal();
console.log(total);
let label = "a";
function growLabel(): string { label += "b"; return "c"; }
label += growLabel();
console.log(label);
// 2. Fields and static fields.
class Box {
  n = 1;
  static count = 5;
  items: number[] = [];
  grow(): number { this.n += 10; return 2; }
  static touch(): number { Box.count *= 2; return 1; }
  run(): void {
    this.n += this.grow();
    this.n *= this.grow();
    Box.count -= Box.touch();
  }
}
const box = new Box();
box.run();
console.log(box.n, Box.count);
// 3. Array elements: the call on the right makes the array grow.
const xs: number[] = [1, 2, 3];
function pushMore(): number { for (let i = 0; i < 100; i++) xs.push(i); return 42; }
xs[1] = pushMore();
console.log(xs[1], xs.length);
xs[0] += pushMore();
console.log(xs[0], xs.length);
// 4. The index before the right-hand side.
const ys: number[] = [0, 0, 0, 0];
let i = 0;
function nextI(): number { i += 1; return i; }
ys[i] = nextI();
ys[nextI()] = i * 10;
ys[i++] = i;
console.log(ys.join(","), i);
// 5. The object before the right-hand side.
let curBox = new Box();
const firstBox = curBox;
function replaceBox(): number { curBox = new Box(); return 99; }
curBox.n = replaceBox();
console.log(firstBox.n, curBox.n);
curBox = firstBox;
curBox.n += replaceBox();
console.log(firstBox.n, curBox.n);
// 6. Dictionaries.
const dict: Record<string, number> = { a: 1, b: 2 };
function touchDict(): number { dict["a"] += 100; return 5; }
dict["a"] += touchDict();
console.log(dict["a"]);
let key = "a";
function nextKey(): number { key = "b"; return 7; }
dict[key] = nextKey();
console.log(dict["a"], dict["b"]);
// 7. Compound assignment for bitwise and remainder.
let bits = 1;
function setBits(): number { bits |= 8; return 2; }
bits |= setBits();
console.log(bits);
let rem = 17;
function cut(): number { rem -= 10; return 5; }
rem %= cut();
console.log(rem);
// 8. Variables shared by closures.
function makeCounter(): () => number {
  let c = 1;
  const inc = (): number => { c += 10; return 1; };
  return (): number => { c += inc(); return c; };
}
console.log(makeCounter()());
// 9. Chained and nested.
let a = 0;
let b = 0;
a = b = bump();
console.log(a, b);
const zs: number[] = [5, 6];
zs[zs.length - 1] = zs.length;
zs[zs.length - 2] = zs.push(7);
console.log(zs.join(","));
console.log("done " + counter);
