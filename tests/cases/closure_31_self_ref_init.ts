// A closure built in the initializer of the const it captures (an object literal method referencing this object): captured by reference, previously a segfault
type Ops = { k: number; add: (a: number) => number; twice: (a: number) => number };
function make(k: number): Ops {
  const res: Ops = {
    k,
    add: (a: number): number => a + k,
    twice(a: number): number {
      return res.add(res.add(a));
    },
  };
  return res;
}
const o = make(3);
console.log(o.twice(1), o.add(2));
