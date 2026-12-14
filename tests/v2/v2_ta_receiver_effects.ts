// Accessors, borrowed methods and proxies have observable per-iteration reads.
class Reader {
  data = new Uint32Array([2, 4, 6, 8]);
  total(n: number) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += this.data[i];
    return sum;
  }
}
let reads = 0;
const one = new Reader();
const two = new Reader();
two.data = new Uint32Array([10, 20, 30, 40]);
const dynamic = {
  get data() {
    return (++reads & 1) ? one.data : two.data;
  }
};
const inherited = Object.create(dynamic);
for (const target of [dynamic, inherited, new Proxy(one, {
  get(obj, key) {
    if (key === 'data') return dynamic.data;
    return Reflect.get(obj, key);
  }
})]) {
  console.log(one.total.call(target, 0), reads);
  console.log(one.total.call(target, 4), reads);
}
Object.defineProperty(inherited, 'data', {get() { throw new Error('own'); }});
console.log(one.total.call(inherited, 0));
try { one.total.call(inherited, 1); } catch (e: any) { console.log(e.message); }
const own = Object.create({data: one.data});
console.log(one.total.call(own, 4));
Object.setPrototypeOf(own, {data: two.data});
console.log(one.total.call(own, 4));

class Mutator {
  data = new Uint32Array([1, 2, 3, 4]);
  choose(other: Mutator, n: number) {
    let current: Mutator = this;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += current.data[i] + other.data[i];
      current = current === this ? other : this;
    }
    return sum;
  }
  change(other: Mutator, n: number) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += this.data[i];
      if (i === 1) other.data = new Uint32Array([5, 6, 7, 8]);
    }
    return sum;
  }
  run(callback: (i: number) => void, n: number) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      callback(i);
      sum += this.data[i];
    }
    return sum;
  }
}
const a = new Mutator();
const b = new Mutator();
b.data = two.data;
console.log(a.choose(b, 4), a.change(a, 4));
console.log(a.run(i => {
  if (i === 1) {
    console.log(a.run(() => {}, 2));
    a.data = b.data;
  }
}, 4));
