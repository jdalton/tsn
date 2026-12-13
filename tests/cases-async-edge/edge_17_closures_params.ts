// Edge case: optional parameters and destructured parameters of async functions, variables rewritten by closures across await, recursive closures, synchronous throws becoming rejections.
interface Opts17 {
  label: string;
  times: number;
}

function wait17(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function repeat17({ label, times }: Opts17, sep: string, extra?: number): Promise<string> {
  let out = "";
  for (let i = 0; i < times; i++) {
    await wait17(0);
    out += (i > 0 ? sep : "") + label;
  }
  return out + (extra === undefined ? "" : "#" + extra);
}

async function counter17(): Promise<number> {
  let hits = 0;
  const bump = (): void => {
    hits++;
  };
  bump();
  await wait17(0);
  bump();
  const delayed = new Promise<void>((resolve) => {
    setTimeout(() => {
      bump();
      resolve();
    }, 1);
  });
  hits += 10;
  await delayed;
  return hits;
}

async function sumTo17(n: number): Promise<number> {
  const go = async (k: number): Promise<number> => {
    if (k === 0) return 0;
    await wait17(0);
    return k + (await go(k - 1));
  };
  return go(n);
}

function fibSync17(n: number): number {
  const fib = (k: number): number => (k < 2 ? k : fib(k - 1) + fib(k - 2));
  return fib(n);
}

async function throwsEarly17(flag: boolean): Promise<string> {
  if (flag) throw new Error("before any await");
  return "fine";
}

async function rejectsWith17(kind: number): Promise<string> {
  await wait17(0);
  if (kind === 1) throw "a string";
  if (kind === 2) throw 404;
  return "ok";
}

function show17(e: unknown): string {
  if (typeof e === "string") return "string " + e;
  if (typeof e === "number") return "number " + e;
  return e instanceof Error ? "error " + e.message : "?";
}

async function main17(): Promise<void> {
  console.log(await repeat17({ label: "x", times: 3 }, "-"), await repeat17({ label: "y", times: 2 }, "+", 7));
  console.log(await counter17(), await sumTo17(5), fibSync17(10));
  const p = throwsEarly17(true);
  console.log("call returned normally");
  console.log(await p.catch((e: unknown) => show17(e)), await throwsEarly17(false));
  for (const kind of [0, 1, 2]) {
    try {
      console.log(await rejectsWith17(kind));
    } catch (e) {
      console.log("caught", show17(e));
    }
  }
  const quick = async (n: number): Promise<number> => n * 2;
  const twice = async (n: number): Promise<number> => quick(await quick(n));
  console.log(await twice(3), await Promise.all([1, 2, 3].map(quick)).then((xs) => xs.join("")));
}

main17();
