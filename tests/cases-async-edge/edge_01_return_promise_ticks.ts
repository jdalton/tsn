// Edge case: an async function returning a Promise goes two extra beats compared to return await; count the beats with a side-by-side then chain.
const log01: string[] = [];

function tick01(name: string, n: number): Promise<void> {
  let p: Promise<void> = Promise.resolve();
  for (let i = 1; i <= n; i++) {
    p = p.then(() => {
      log01.push(name + i);
    });
  }
  return p;
}

async function plain01(): Promise<number> {
  return 1;
}

async function viaAwait01(): Promise<number> {
  return await Promise.resolve(2);
}

async function viaReturn01(): Promise<number> {
  return Promise.resolve(3);
}

async function chained01(): Promise<number> {
  return viaReturn01();
}

async function main01(): Promise<void> {
  plain01().then((v) => {
    log01.push("plain=" + v);
  });
  viaAwait01().then((v) => {
    log01.push("await=" + v);
  });
  viaReturn01().then((v) => {
    log01.push("return=" + v);
  });
  chained01().then((v) => {
    log01.push("chained=" + v);
  });
  await tick01("t", 9);
  console.log(log01.join(" "));
}

main01();
