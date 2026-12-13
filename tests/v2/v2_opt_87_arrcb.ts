// Callback-taking array methods on receivers that may not be arrays (IPred::ProtoG): the lib method is inlined behind a
// comparison of the loaded method with it; anything else (own map, other classes, borrowed methods) calls what was loaded.
// (run from a loop: guarded copies are made only in functions a loop runs, driver.rs cold_proto_g)
function main() {
  type Handler = (e: number) => number;
  const reg = new Map<string, Handler[]>();
  function on(t: string, h: Handler) {
    const l = reg.get(t);
    if (l) l.push(h);
    else reg.set(t, [h]);
  }
  function emit(t: string, e: number): number[] {
    const l = reg.get(t);
    return l ? l.slice().map((h) => h(e)) : [];
  }
  on("a", (e) => e + 1);
  on("a", (e) => e * 2);
  console.log(emit("a", 5).join(","), emit("b", 1).length);

  // any receiver: arrays, an object with its own map, a class with map, an array-like borrowing Array.prototype.map
  class Box {
    v: number;
    constructor(v: number) {
      this.v = v;
    }
    map(f: (x: number) => number) {
      return new Box(f(this.v));
    }
  }
  const own = { map: (f: (x: number) => number) => "own:" + f(1) };
  const like: any = { length: 2, 0: 10, 1: 20, map: Array.prototype.map };
  const rs: any[] = [[1, 2, 3], own, new Box(4), like];
  for (const r of rs) {
    const out = r.map((x: number) => x * 3);
    console.log(out instanceof Box ? "Box " + out.v : String(out));
  }

  // an array with its own map, and an Array subclass
  const shadow: any = [1, 2];
  shadow.map = () => "shadowed";
  console.log(shadow.map((x: number) => x));
  class MyArr extends Array<number> {}
  const ma = MyArr.from([1, 2, 3]);
  const mm = ma.map((x) => x + 1);
  console.log(mm instanceof MyArr, mm.join(","));

  // holes, length changes during the walk, thisArg, index and array arguments
  const holes: any[] = [1, , 3];
  let seen = 0;
  holes.forEach(() => seen++);
  console.log(seen, JSON.stringify(holes.map((x: number) => x * 2)), 1 in holes.map((x: number) => x));
  const grow = [1, 2, 3];
  const visited: number[] = [];
  grow.forEach((x, i, a) => {
    visited.push(x);
    if (i === 0) a.push(99);
    if (i === 1) a.length = 2;
  });
  console.log(visited.join(","), grow.join(","));
  const ctx = { k: 10 };
  console.log([1, 2].map(function (this: { k: number }, x, i, a) { return x * this.k + i + a.length; }, ctx).join(","));

  // the other methods, on values the solve cannot prove arrays
  function pick(n: number): any {
    return n > 0 ? [3, 1, 4, 1, 5, 9, 2, 6] : { filter: () => "f", some: () => "s", every: () => "e", find: () => "d", findIndex: () => "i", reduce: () => "r", forEach: () => "fe" };
  }
  for (const n of [1, 0]) {
    const v = pick(n);
    const fe: number[] = [];
    const r = v.forEach((x: number) => fe.push(x));
    console.log(
      String(v.filter((x: number) => x % 2 === 1)),
      v.some((x: number) => x > 8),
      v.every((x: number) => x > 0),
      v.find((x: number) => x > 4),
      v.findIndex((x: number) => x > 4),
      v.reduce((a: number, x: number) => a + x, 0),
      v.reduce((a: number, x: number) => a + x),
      String(r),
      fe.length,
    );
  }
  // reduce of an empty array without an initial value throws; a callback that is not callable throws
  try {
    ([] as number[]).reduce((a, x) => a + x);
  } catch (e) {
    console.log((e as Error).constructor.name);
  }
  try {
    (pick(1) as any).map(5);
  } catch (e) {
    console.log((e as Error).constructor.name);
  }
  // exceptions out of the callback, and a callback that is a bound / native function
  try {
    [1, 2, 3].forEach((x) => {
      if (x === 2) throw new Error("stop at " + x);
    });
  } catch (e) {
    console.log((e as Error).message);
  }
  console.log(["1", "2", "3"].map(Number).join("+"), ["a", "b"].map(String.prototype.toUpperCase.call.bind(String.prototype.toUpperCase)).join(""));
}
for (let round = 0; round < 1; round++) main();
