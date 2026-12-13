// Edge case: the ordering when all / allSettled / race / any meet already-resolved Promises, compared with a side-by-side then chain.
const log08: string[] = [];

function chain08(name: string, n: number): void {
  let p: Promise<void> = Promise.resolve();
  for (let i = 1; i <= n; i++) {
    p = p.then(() => {
      log08.push(name + i);
    });
  }
}

function later08(v: number, ms: number, fail: boolean): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (fail) reject(new Error("e" + v));
      else resolve(v);
    }, ms);
  });
}

function why08(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function main08(): Promise<void> {
  Promise.all([Promise.resolve(1), Promise.resolve(2)]).then((vs) => {
    log08.push("all " + vs.join("+"));
  });
  Promise.race([Promise.resolve(3), Promise.resolve(4)]).then((v) => {
    log08.push("race " + v);
  });
  Promise.any([Promise.reject(new Error("x")), Promise.resolve(5)]).then((v) => {
    log08.push("any " + v);
  });
  const two: Promise<number>[] = [Promise.resolve(6), Promise.reject(new Error("y"))];
  Promise.allSettled(two).then((rs) => {
    log08.push("settled " + rs.map((r) => r.status).join("/"));
  });
  Promise.all([Promise.resolve(1), Promise.reject(new Error("z"))]).catch((e: unknown) => {
    log08.push("all-rejected " + why08(e));
  });
  chain08("t", 6);
  await later08(0, 1, false);
  console.log(log08.join(" "));

  // In each group below the delays are spread apart, and between groups we wait for all remaining timers of the previous group to expire:
  // When delays are close, or a previous group's timers have not expired, which one fires first in Node depends on how long things were blocked, and is unstable.
  const mixed = await Promise.allSettled([later08(1, 30, false), later08(2, 10, true), later08(3, 20, false)]);
  const parts: string[] = [];
  for (const r of mixed) {
    if (r.status === "fulfilled") parts.push("ok:" + r.value);
    else parts.push("no:" + why08(r.reason));
  }
  console.log(parts.join(" "));

  console.log(await Promise.race([later08(1, 30, false), later08(2, 10, false), later08(3, 20, true)]));
  await later08(0, 40, false);
  try {
    await Promise.race([later08(1, 30, false), later08(2, 10, true)]);
  } catch (e) {
    console.log("race rejected", why08(e));
  }
  await later08(0, 40, false);
  console.log(await Promise.any([later08(1, 30, false), later08(2, 10, true), later08(3, 20, false)]));
  await later08(0, 40, false);
  try {
    await Promise.all([later08(1, 20, false), later08(2, 10, true), later08(3, 30, true)]);
  } catch (e) {
    console.log("all rejected", why08(e));
  }
  await later08(0, 40, false);
  const names = await Promise.all(["a", "b"].map(async (s, i) => {
    await later08(0, 20 - i * 10, false);
    return s + i;
  }));
  console.log(names.join(","));
  await later08(0, 10, false);
  console.log("done");
}

main08();
