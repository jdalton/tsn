// Edge case: async generator beat counts: yield, for await's next(), return() triggered by break, compared with a side-by-side then chain.
const log14: string[] = [];

function chain14(name: string, n: number): void {
  let p: Promise<void> = Promise.resolve();
  for (let i = 1; i <= n; i++) {
    p = p.then(() => {
      log14.push(name + i);
    });
  }
}

async function* count14(limit: number): AsyncGenerator<number, void, void> {
  log14.push("gen:start");
  try {
    for (let i = 1; i <= limit; i++) {
      log14.push("gen:before-yield-" + i);
      yield i;
      log14.push("gen:after-yield-" + i);
    }
    log14.push("gen:end");
  } finally {
    log14.push("gen:finally");
  }
}

async function all14(): Promise<void> {
  const g = count14(2);
  log14.push("created");
  for await (const v of g) {
    log14.push("got-" + v);
  }
  log14.push("loop-done");
}

async function early14(): Promise<void> {
  for await (const v of count14(5)) {
    log14.push("got-" + v);
    if (v === 2) {
      log14.push("break");
      break;
    }
  }
  log14.push("after-break");
}

async function main14(): Promise<void> {
  const a = all14();
  chain14("t", 12);
  await a;
  await Promise.resolve();
  console.log(log14.join(" "));
  log14.length = 0;
  const b = early14();
  chain14("u", 14);
  await b;
  await Promise.resolve();
  await Promise.resolve();
  console.log(log14.join(" "));
}

main14();
