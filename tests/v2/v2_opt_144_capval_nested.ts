// Captured by value through nested closures and in async functions / generators (mir_capval.rs): a variable assigned
// before the closures that capture it are made, and never after, reaches an inner closure (the outer one hands it on) as a
// value; the parameters an async function passes a cell along are seen through (inline.rs simplify_cell_phis). Variables
// written after capture, or written by an inner closure, stay cells.
type Opts = { id?: string; n?: number };

function plain(fn: () => number, options: Opts, w: { id: string }): Promise<number> {
  const id = options.id ?? "x";
  options = { ...options, id };
  w.id = id;
  return new Promise<number>((resolve) => {
    const run = () => resolve(fn() + options.id!.length + w.id.length);
    run();
  });
}

async function viaAsync(fn: () => number, options: Opts, w: { id: string }): Promise<number> {
  const id = options.id ?? "yy";
  options = { ...options, id };
  w.id = id;
  await null;
  return new Promise<number>((resolve, reject) => {
    const run = async () => {
      await null;
      if (options.n === -1) reject(new Error("neg"));
      resolve(fn() * 10 + options.id!.length + w.id.length);
    };
    void run();
  });
}

// written after the closure is made: a cell (the closure sees the later value)
async function later(): Promise<string> {
  let s = "a";
  const get = () => () => s;
  await null;
  s = "b";
  return get()();
}

// written by the inner closure: a cell shared by both levels
function counter(): () => () => number {
  let c = 0;
  return () => () => ++c;
}

// a generator handing a captured value to a nested closure across yields
function* gen(base: number): Generator<number> {
  let k = base * 2;
  k = k + 1;
  const outer = () => (d: number) => k + d;
  const f = outer();
  for (let i = 0; i < 3; i++) yield f(i);
}

// a loop: each iteration's cell is its own
function perIter(): number[] {
  const fs: (() => () => number)[] = [];
  for (let i = 0; i < 3; i++) {
    const j = i * i;
    fs.push(() => () => j);
  }
  return fs.map((f) => f()());
}

async function main() {
  const w = { id: "" };
  console.log(await plain(() => 1, {}, w), w.id);
  console.log(await viaAsync(() => 2, { id: "abc" }, w), w.id);
  try {
    await viaAsync(() => 3, { n: -1 }, w);
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
  console.log(await later());
  const inc = counter();
  const a = inc(), b = inc();
  console.log(a(), a(), b());
  console.log([...gen(4)].join(","));
  console.log(perIter().join(","));
  let total = 0;
  for (let r = 0; r < 200; r++) total += await plain(() => r, { id: "r" + r }, w);
  console.log(total);
}
main();
