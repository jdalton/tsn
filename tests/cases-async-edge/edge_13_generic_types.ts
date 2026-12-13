// Edge case: T in Promise<T> is various types: void, number, string, boolean, object, array, nullable; generic async functions.
interface Item13 {
  id: number;
  tags: string[];
}

function wait13(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function delayed13<T>(value: T, ms: number): Promise<T> {
  await wait13(ms);
  return value;
}

async function maybe13(n: number): Promise<number | undefined> {
  await wait13(0);
  return n > 1 ? n : undefined;
}

async function find13(items: Item13[], id: number): Promise<Item13 | undefined> {
  await wait13(0);
  return items.find((it) => it.id === id);
}

async function nothing13(): Promise<void> {
  await wait13(0);
}

async function main13(): Promise<void> {
  const n = await delayed13(41, 1);
  const s = await delayed13("text", 0);
  const b = await delayed13(n > 40, 0);
  const arr = await delayed13([1, 2, 3], 0);
  const item = await delayed13<Item13>({ id: 7, tags: ["x", "y"] }, 0);
  console.log(n + 1, s.toUpperCase(), b, arr.length, item.id, item.tags.join("/"));
  const u1 = await maybe13(1);
  const u2 = await maybe13(2);
  console.log(u1 === undefined, u2 === undefined ? -1 : u2 + 1);
  const items: Item13[] = [item, { id: 8, tags: [] }];
  const hit = await find13(items, 8);
  const miss = await find13(items, 9);
  console.log(hit !== undefined ? hit.id : -1, miss === undefined);
  const v = await nothing13();
  console.log(v === undefined);
  const texts: Promise<string>[] = ["a", "b", "c"].map((t, i) => delayed13(t + i, 3 - i));
  console.log((await Promise.all(texts)).join(""));
  const flags = await Promise.all([delayed13(true, 1), delayed13(false, 0)]);
  console.log(flags[0], flags[1]);
  const nested: Promise<number[]> = delayed13([4, 5], 0).then((xs) => xs.map((x) => x * 2));
  console.log((await nested).join(","));
  const voids = await Promise.all([nothing13(), nothing13()]);
  console.log(voids.length);
}

main13();
