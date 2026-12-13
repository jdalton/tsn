// Edge case: closing the generator when for await returns / throws midway; the generator itself throwing; await inside finally; nested for await.
const log15: string[] = [];

function wait15(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function* source15(name: string, n: number, failAt: number): AsyncGenerator<string> {
  try {
    for (let i = 0; i < n; i++) {
      await wait15(0);
      if (i === failAt) throw new Error(name + " broke at " + i);
      yield name + i;
    }
  } finally {
    log15.push(name + ":cleanup-start");
    await wait15(0);
    log15.push(name + ":cleanup-end");
  }
}

async function firstMatch15(want: string): Promise<string> {
  for await (const item of source15("a", 5, -1)) {
    log15.push("see " + item);
    if (item === want) return "found " + item;
  }
  return "none";
}

async function throwInBody15(): Promise<string> {
  try {
    for await (const item of source15("b", 5, -1)) {
      log15.push("see " + item);
      if (item === "b1") throw new Error("consumer gave up");
    }
    return "finished";
  } catch (e) {
    return "caught " + (e instanceof Error ? e.message : "?");
  } finally {
    log15.push("consumer finally");
  }
}

async function genThrows15(): Promise<string> {
  try {
    for await (const item of source15("c", 5, 2)) {
      log15.push("see " + item);
    }
    return "finished";
  } catch (e) {
    return "caught " + (e instanceof Error ? e.message : "?");
  }
}

async function nested15(): Promise<string> {
  const seen: string[] = [];
  for await (const outer of source15("o", 3, -1)) {
    for await (const inner of source15("i", 3, -1)) {
      if (inner === "i1") continue;
      seen.push(outer + inner);
      if (inner === "i2" && outer === "o1") return seen.join(",");
    }
  }
  return "no early exit " + seen.join(",");
}

async function* relay15(): AsyncGenerator<string> {
  try {
    for await (const item of source15("r", 4, -1)) {
      yield item.toUpperCase();
    }
  } finally {
    log15.push("relay:cleanup");
  }
}

async function viaRelay15(): Promise<string> {
  const got: string[] = [];
  for await (const item of relay15()) {
    got.push(item);
    if (got.length === 2) break;
  }
  return got.join("+");
}

async function main15(): Promise<void> {
  console.log(await firstMatch15("a1"), "|", log15.join(" "));
  log15.length = 0;
  console.log(await firstMatch15("zz"), "|", log15.join(" "));
  log15.length = 0;
  console.log(await throwInBody15(), "|", log15.join(" "));
  log15.length = 0;
  console.log(await genThrows15(), "|", log15.join(" "));
  log15.length = 0;
  console.log(await nested15(), "|", log15.join(" "));
  log15.length = 0;
  console.log(await viaRelay15(), "|", log15.join(" "));
  const empty: string[] = [];
  for await (const item of source15("e", 0, -1)) {
    empty.push(item);
  }
  console.log(empty.length);
}

main15();
