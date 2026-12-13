// Edge case: await everywhere inside try/catch/finally: finally on the return path, re-throwing inside finally, nesting, re-throw.
const log05: string[] = [];

function wait05(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fail05(msg: string): Promise<number> {
  await wait05(0);
  throw new Error(msg);
}

async function retInTry05(n: number): Promise<number> {
  try {
    await wait05(0);
    if (n > 1) return n * 10;
    log05.push("small");
    return n;
  } finally {
    log05.push("fin " + n);
    await wait05(0);
    log05.push("fin done " + n);
  }
}

async function nested05(kind: number): Promise<string> {
  let out = "";
  try {
    try {
      out += "a";
      if (kind === 1) await fail05("inner");
      out += "b";
    } catch (e) {
      out += "c";
      await wait05(0);
      if (kind === 1) throw new Error("rethrown");
    } finally {
      out += "d";
      await wait05(0);
      out += "e";
    }
    out += "f";
  } catch (e) {
    out += "g:" + (e instanceof Error ? e.message : "?");
  } finally {
    out += "h";
  }
  return out;
}

async function throwInFinally05(): Promise<number> {
  try {
    try {
      return 1;
    } finally {
      await wait05(0);
      throw new Error("finally wins");
    }
  } catch (e) {
    log05.push("outer caught " + (e instanceof Error ? e.message : "?"));
    return 2;
  }
}

async function uncaught05(): Promise<number> {
  try {
    return await fail05("no catch");
  } finally {
    log05.push("cleanup");
  }
}

async function main05(): Promise<void> {
  console.log(await retInTry05(1), await retInTry05(2), log05.join(","));
  console.log(await nested05(0), await nested05(1));
  log05.length = 0;
  console.log(await throwInFinally05(), log05.join(","));
  log05.length = 0;
  try {
    await uncaught05();
  } catch (e) {
    log05.push("main caught " + (e instanceof Error ? e.message : "?"));
  }
  console.log(log05.join(","));
  const settled = await uncaught05().then(
    (v) => "ok " + v,
    (e: unknown) => "rejected " + (e instanceof Error ? e.message : "?"),
  );
  console.log(settled);
}

main05();
