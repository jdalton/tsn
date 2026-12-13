// Edge case: awaiting a non-Promise value also yields one beat; awaiting an already-resolved Promise yields only one beat.
const log04: string[] = [];

async function a04(): Promise<void> {
  log04.push("a1");
  const x = await 5;
  log04.push("a2 " + x);
  const s = await "str";
  log04.push("a3 " + s);
  await undefined;
  log04.push("a4");
}

async function b04(): Promise<void> {
  log04.push("b1");
  await Promise.resolve();
  log04.push("b2");
  await Promise.resolve();
  log04.push("b3");
  await Promise.resolve();
  log04.push("b4");
}

async function c04(): Promise<number> {
  log04.push("c1");
  return 7;
}

async function main04(): Promise<void> {
  const pa = a04();
  const pb = b04();
  const pc = c04();
  log04.push("sync");
  const n = await pc;
  log04.push("main " + n);
  await pa;
  await pb;
  console.log(log04.join(" "));
}

main04();
