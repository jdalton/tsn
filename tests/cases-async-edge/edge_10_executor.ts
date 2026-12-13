// Edge case: the executor runs immediately; resolve / reject only take effect the first time; a throw inside the executor equals reject.
function why10(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function main10(): Promise<void> {
  const order: string[] = [];
  const first = new Promise<number>((resolve, reject) => {
    order.push("executor");
    resolve(1);
    resolve(2);
    reject(new Error("ignored"));
  });
  order.push("after new");
  console.log(await first, order.join(","));

  const second = new Promise<string>((resolve, reject) => {
    reject(new Error("first reject"));
    resolve("ignored");
    reject(new Error("second reject"));
  });
  try {
    await second;
  } catch (e) {
    console.log("rejected", why10(e));
  }

  const third = new Promise<number>(() => {
    throw new Error("thrown in executor");
  });
  console.log(await third.catch((e: unknown) => why10(e).length));

  const fourth = new Promise<number>((resolve) => {
    resolve(4);
    throw new Error("after resolve, ignored");
  });
  console.log(await fourth);

  const text = await new Promise<string>((resolve, reject) => {
    setTimeout(() => reject("plain string reason"), 1);
    setTimeout(() => resolve("too late"), 2);
  }).catch((e: unknown) => "caught " + String(e));
  console.log(text);

  let kept: (v: number) => void = () => {};
  const held = new Promise<number>((resolve) => {
    kept = resolve;
  });
  setTimeout(() => kept(42), 1);
  console.log(await held);
}

main10();
