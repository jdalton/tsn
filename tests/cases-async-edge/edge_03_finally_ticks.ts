// Edge case: finally's beat count, having to wait when finally returns a Promise, and a throw inside finally replacing the original result.
const log03: string[] = [];

function chain03(name: string, n: number): void {
  let p: Promise<void> = Promise.resolve();
  for (let i = 1; i <= n; i++) {
    p = p.then(() => {
      log03.push(name + i);
    });
  }
}

function wait03(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function main03(): Promise<void> {
  Promise.resolve(1)
    .finally(() => {
      log03.push("fin-a");
    })
    .then((v) => {
      log03.push("after-a " + v);
    });
  chain03("x", 6);
  await wait03(1);
  console.log(log03.join(" "));
  log03.length = 0;

  Promise.reject(new Error("boom"))
    .finally(() => {
      log03.push("fin-b");
    })
    .catch((e: unknown) => {
      log03.push("caught-b " + (e instanceof Error ? e.message : "?"));
    });
  chain03("y", 6);
  await wait03(1);
  console.log(log03.join(" "));
  log03.length = 0;

  const slow = Promise.resolve("v")
    .finally(() => {
      log03.push("fin-c start");
      return wait03(2).then(() => {
        log03.push("fin-c done");
      });
    })
    .then((v) => {
      log03.push("after-c " + v);
      return v;
    });
  console.log(await slow, log03.join(" "));
  log03.length = 0;

  try {
    await Promise.resolve(5).finally(() => {
      throw new Error("from finally");
    });
    log03.push("not here");
  } catch (e) {
    log03.push("caught-d " + (e instanceof Error ? e.message : "?"));
  }
  try {
    await Promise.reject(new Error("original")).finally(() => Promise.reject(new Error("replaced")));
  } catch (e) {
    log03.push("caught-e " + (e instanceof Error ? e.message : "?"));
  }
  console.log(log03.join(" "));
}

main03();
