// a.push(x, y): all arguments are evaluated first, then put in one by one (previously y was read after x had been put in, so it read the modified array).
const a: number[] = [];
a.push(1, a.length);
a.push(a.length, a.length);
a.push(a[0], a[a.length - 1], a.length);
console.log(a.join(","));

class Box {
  items: number[] = [];
  n = 0;
  next(): number {
    this.n += 1;
    return this.n;
  }
  fill(): void {
    this.items.push(this.next(), this.items.length, this.next(), this.n);
  }
}
const b = new Box();
b.fill();
b.fill();
console.log(b.items.join(","));

// The receiver is evaluated before the arguments.
let cur: number[] = [];
const old = cur;
function swap(): number {
  cur = [100];
  return 7;
}
cur.push(swap());
console.log(old.join(","), cur.join(","));

// unshift / splice / concat / indexOf: arguments are evaluated left to right.
let t = 0;
const tick = (): number => ++t;
const c: number[] = [9];
c.unshift(tick(), tick(), c.length);
c.splice(tick() - 3, 0, tick(), c.length);
console.log(c.join(","), c.indexOf(tick(), tick() - 6), c.includes(9, tick() - 7));
const d = c.concat([tick()], tick(), [c.length]);
console.log(d.join(","), [3, 1, 2].sort((x, y) => x - y).join(tick() > 0 ? "-" : "+"));
const strs: string[] = ["b"];
strs.push("a" + strs.length, strs.join("") + "!");
console.log(strs.slice(tick() - tick() + 1).reverse().join("|"));
