// Edge case: when await sits in the middle of an expression, the preceding operands are evaluated first and use the values from before suspension.
const log12: string[] = [];
let shared12 = 1;

function note12(tag: string, v: number): number {
  log12.push(tag);
  return v;
}

async function slow12(tag: string, v: number): Promise<number> {
  log12.push(tag + ":start");
  await Promise.resolve();
  shared12 += 100;
  log12.push(tag + ":end");
  return v;
}

function add12(a: number, b: number, c: number): number {
  return a + b + c;
}

interface Pair12 {
  left: number;
  right: number;
}

async function main12(): Promise<void> {
  const sum = note12("a", 1) + (await slow12("b", 2)) + note12("c", 3);
  console.log(sum, log12.join(" "));
  log12.length = 0;

  const viaCall = add12(note12("x", shared12), await slow12("y", 10), note12("z", shared12));
  console.log(viaCall, log12.join(" "));
  log12.length = 0;

  let local = 5;
  const mix = local + (await slow12("m", 1)) + local++;
  console.log(mix, local);

  const text = `${note12("t1", 1)}-${await slow12("t2", 2)}-${note12("t3", 3)}`;
  console.log(text, log12.join(" "));
  log12.length = 0;

  const pair: Pair12 = { left: note12("left", shared12), right: await slow12("right", 9) };
  console.log(pair.left, pair.right, shared12);

  const list = [note12("e0", 0), await slow12("e1", 1), await slow12("e2", 2), note12("e3", 3)];
  console.log(list.join(","), log12.join(" "));
  log12.length = 0;

  const holder: number[] = [0, 0];
  holder[note12("idx", 1)] = await slow12("val", 77);
  console.log(holder.join(","), log12.join(" "));

  let total = 0;
  total += await slow12("p", 4);
  total += await slow12("q", 5);
  console.log(total, (await slow12("r", 6)) > 5 ? "big" : "small", await slow12("s", 1), await slow12("u", 2));
  const nestedAwait = await slow12("outer", await slow12("inner", 3));
  console.log(nestedAwait, shared12);
}

main12();
