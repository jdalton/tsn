// Edge case: then callbacks returning a plain value, a resolved Promise, or a pending Promise, each being late by a few beats.
const log02: string[] = [];

function mark02(s: string): void {
  log02.push(s);
}

function later02(v: number, ms: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(v), ms);
  });
}

async function main02(): Promise<void> {
  const base = Promise.resolve(10);
  base.then((v) => v + 1).then((v) => mark02("plain " + v));
  base.then((v) => Promise.resolve(v + 2)).then((v) => mark02("wrapped " + v));
  base
    .then((v) => {
      mark02("first " + v);
      return v;
    })
    .then((v) => {
      mark02("second " + v);
      return v;
    })
    .then((v) => {
      mark02("third " + v);
      return v;
    })
    .then((v) => {
      mark02("fourth " + v);
    });
  base.then((v) => later02(v + 3, 1)).then((v) => mark02("timer " + v));
  const same = Promise.resolve(base);
  mark02("same " + (same === base));
  await later02(0, 3);
  console.log(log02.join(" | "));
  const text: Promise<string> = Promise.resolve("a").then((s) => s + "b");
  const flag: Promise<boolean> = text.then((s) => s.length === 2);
  console.log(await text, await flag);
}

main02();
