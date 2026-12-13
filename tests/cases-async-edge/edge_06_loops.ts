// Edge case: await in various loops and switch, break / continue / labeled jumps, closures capturing loop variables.
function wait06(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function double06(n: number): Promise<number> {
  await wait06(0);
  return n * 2;
}

async function main06(): Promise<void> {
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    if (i === 1) continue;
    const d = await double06(i);
    if (d > 8) break;
    sum += d;
  }
  console.log("for", sum);

  let w = 0;
  let acc = "";
  while (w < 4) {
    w++;
    if (w === 2) {
      await wait06(0);
      continue;
    }
    acc += await double06(w);
    acc += ",";
  }
  console.log("while", acc);

  let d = 0;
  do {
    d += await double06(1);
  } while (d < 7);
  console.log("do", d);

  const words: string[] = ["a", "b", "c", "d"];
  const seen: string[] = [];
  for (const word of words) {
    if (word === "b") continue;
    const up = await Promise.resolve(word.toUpperCase());
    seen.push(up);
    if (word === "c") break;
  }
  console.log("for-of", seen.join(""));

  const pairs: string[] = [];
  outer: for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const v = await double06(i + j);
      if (j === 2) continue outer;
      if (v === 6) break outer;
      pairs.push(i + "" + j);
    }
  }
  console.log("labeled", pairs.join(","));

  const kinds: string[] = [];
  for (let k = 0; k < 4; k++) {
    switch (k) {
      case 0:
        kinds.push("zero " + (await double06(5)));
        break;
      case 1:
        await wait06(0);
        kinds.push("one");
      case 2:
        kinds.push("fall " + k);
        break;
      default:
        kinds.push("other " + (await double06(k)));
    }
  }
  console.log("switch", kinds.join("; "));

  const thunks: (() => number)[] = [];
  for (let i = 0; i < 3; i++) {
    const sq = await double06(i);
    thunks.push(() => sq + i);
  }
  for (const item of words) {
    await wait06(0);
    thunks.push(() => item.length);
  }
  console.log("closures", thunks.map((t) => t()).join(","));

  const matrix: number[][] = [
    [1, 2],
    [3, 4],
  ];
  let total = 0;
  for (const row of matrix) {
    for (const cell of row) {
      total += await double06(cell);
    }
  }
  console.log("nested", total);
}

main06();
