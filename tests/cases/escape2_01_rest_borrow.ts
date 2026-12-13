// Borrowed rest arrays (src/escape_rest.rs): a ...rest array that every callee only reads lives on the call site's stack.
// The cases that must NOT borrow (the callee keeps, returns, mutates or captures the array, or lets an element escape) are here too.

function sum(...xs: number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return s + xs.length;
}

function fmt(sep: string, ...parts: string[]): string {
  return parts.join(sep) + "/" + parts.indexOf("b") + "/" + parts.includes("z");
}

function first(...xs: { v: number }[]): number {
  return xs.length ? xs[0].v : -1;
}

class Logger {
  lines: string[] = [];
  constructor(verbose: boolean) {
    if (verbose) this.debug = (...args: unknown[]) => console.log("dbg", args.length, JSON.stringify(args));
  }
  debug(..._: unknown[]) {}
  say(...words: string[]) {
    console.log(...words);
  }
}

// Must not borrow: keeps the array
class Keeper {
  kept: number[][] = [];
  keep(...xs: number[]) {
    this.kept.push(xs);
  }
}

// Must not borrow: returns the array / an element object
function same(...xs: number[]): number[] {
  return xs;
}
function pick(...xs: { v: number }[]): { v: number } {
  return xs[xs.length - 1];
}

// Must not borrow: mutates it
function grow(...xs: number[]): number {
  xs.push(99);
  xs[0] = -1;
  return xs.length + xs[0];
}

// Must not borrow: a closure captures it
function later(...xs: number[]): () => number {
  return () => xs.length;
}

// Spread into another borrowing function, and recursion
function total(...xs: number[]): number {
  return xs.length <= 1 ? sum(...xs) : sum(...xs) + total2(xs.length);
}
function total2(n: number): number {
  return n > 0 ? total(n - 1) : 0;
}

// Throws while reading: the array is still fine afterwards
function strict(...xs: number[]): number {
  if (xs.length > 2) throw new Error("too many: " + xs.join(","));
  return xs.length;
}

function main() {
  let acc = 0;
  for (let i = 0; i < 1000; i++) acc += sum(i, 1, 2);
  console.log(acc, sum(), sum(5));
  console.log(fmt("-", "a", "b", "c"), fmt("+"));
  console.log(first({ v: 7 }, { v: 8 }), first());

  const quiet = new Logger(false);
  const loud = new Logger(true);
  for (let i = 0; i < 3; i++) {
    quiet.debug("x", i, { i });
    loud.debug("y", i, { i });
    loud.say("w", String(i));
  }

  const k = new Keeper();
  k.keep(1, 2);
  k.keep(3);
  console.log(JSON.stringify(k.kept), k.kept[0] !== k.kept[1]);

  const a = same(1, 2, 3);
  const b = same(1, 2, 3);
  a.push(4);
  console.log(JSON.stringify(a), JSON.stringify(b), a === b);
  const p = pick({ v: 1 }, { v: 2 });
  console.log(p.v);
  console.log(grow(1, 2, 3));
  const fs: (() => number)[] = [];
  for (let i = 0; i < 3; i++) fs.push(later(...[i, i, i].slice(0, i)));
  console.log(fs.map((f) => f()).join(","));
  console.log(total(1, 2, 3, 4));

  let n = 0;
  console.log(sum(n++, n++, 10), n);
  try {
    strict(1, 2, 3);
  } catch (e) {
    console.log((e as Error).message);
  }
  console.log(strict(4, 5));
}
main();
