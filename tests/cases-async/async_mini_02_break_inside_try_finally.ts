// In async functions and async generators: try { loop { ... break / continue ... } } finally { ... } - the jump target is inside the try,
// and does not pass through finally (mini-agent's way of reading the SSE body: for (;;) { const { done } = await reader.read(); if (done) break; ... } finally { releaseLock() })
const tick = (v: number) => new Promise<number>((r) => setTimeout(() => r(v), 1));

async function* lines(n: number): AsyncGenerator<string> {
  let i = 0;
  try {
    for (;;) {
      const v = await tick(i++);
      if (v === 1) continue;
      if (v >= n) break;
      yield "line " + v;
    }
    console.log("loop done");
  } finally {
    console.log("release");
  }
}

async function sum(xs: number[]): Promise<number> {
  let s = 0;
  try {
    for (const x of xs) {
      const v = await tick(x);
      if (v < 0) break;
      if (v === 0) continue;
      s += v;
    }
    while (true) {
      await tick(0);
      break;
    }
  } finally {
    console.log("finally", s);
  }
  return s;
}

async function main(): Promise<void> {
  for await (const l of lines(4)) console.log(l);
  console.log(await sum([1, 0, 2, -1, 5]));
  // for await stopped early: the generator's finally still runs
  for await (const l of lines(10)) {
    console.log(l);
    if (l === "line 2") break;
  }
}
main();
