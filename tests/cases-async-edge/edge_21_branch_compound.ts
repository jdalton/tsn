// Edge case: a && await b, a || await b, a ?? await b, c ? await x : y are only evaluated when needed;
// Global variables / fields / variables shared with closures += await ...: the old value read before the await is used (under concurrency an "update is lost", same as JS).
const log21: string[] = [];
let shared21 = 0;

async function num21(tag: string, n: number): Promise<number> {
  log21.push(tag);
  await Promise.resolve();
  return n;
}

async function flag21(tag: string, b: boolean): Promise<boolean> {
  log21.push(tag);
  await Promise.resolve();
  return b;
}

async function maybe21(tag: string, n: number): Promise<number | undefined> {
  log21.push(tag);
  await Promise.resolve();
  return n > 0 ? n : undefined;
}

async function addShared21(tag: string, n: number): Promise<void> {
  shared21 += await num21(tag, n);
}

class Acc21 {
  total = 0;
  label = "";
  async add(tag: string, n: number): Promise<void> {
    this.total += await num21(tag, n);
    this.label += await Promise.resolve(tag);
  }
}

async function main21(): Promise<void> {
  const t = true;
  const f = false;
  const a = t && (await flag21("a", true));
  const b = f && (await flag21("b (must not run)", true));
  const c = t || (await flag21("c (must not run)", false));
  const d = f || (await flag21("d", false));
  console.log(a, b, c, d, log21.join(","));
  log21.length = 0;

  const some: number | undefined = await maybe21("m1", 5);
  const none: number | undefined = await maybe21("m2", 0);
  const e1 = some ?? (await num21("e1 (must not run)", -1));
  const e2 = none ?? (await num21("e2", -2));
  const g1 = e1 > 0 ? await num21("g1", 10) : await num21("g1 (must not run)", 20);
  const g2 = e2 > 0 ? 30 : await num21("g2", 40);
  const g3 = e2 > 0 ? await num21("g3 (must not run)", 50) : 60;
  console.log(e1, e2, g1, g2, g3, log21.join(","));
  log21.length = 0;

  t && (await num21("stmt-and", 1));
  f || (await num21("stmt-or", 1));
  f && (await num21("stmt (must not run)", 1));
  const text = "n=" + (t ? await num21("in-concat", 7) : 0) + "!";
  console.log(text, log21.join(","));
  log21.length = 0;

  // Two concurrent += await: both read the old value 0 before awaiting, and the later write overwrites the earlier one
  await Promise.all([addShared21("s1", 1), addShared21("s2", 10)]);
  console.log("shared", shared21);
  shared21 += await num21("s3", 100);
  console.log("shared", shared21);

  const acc = new Acc21();
  await Promise.all([acc.add("x", 1), acc.add("y", 10)]);
  await acc.add("z", 100);
  console.log("acc", acc.total, acc.label);

  let captured = 0;
  const bump = async (n: number): Promise<void> => {
    captured += await num21("cap", n);
  };
  await Promise.all([bump(1), bump(10)]);
  captured -= await num21("cap", 3);
  captured *= await num21("cap", 2);
  console.log("captured", captured);

  let local = 1;
  local += (local = 5) + (await num21("loc", 10));
  console.log("local", local);
  let s = "a";
  s += await Promise.resolve("b");
  s += (await num21("str", 1)) + "c";
  console.log(s);
}

main21();
