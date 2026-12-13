// Edge case: await appearing in positions such as if / switch / for's initializer / return / throw / a method call's receiver / subscript.
interface Rec18 {
  n: number;
  tags: string[];
}

async function num18(n: number): Promise<number> {
  await Promise.resolve();
  return n;
}

async function rec18(n: number): Promise<Rec18> {
  await Promise.resolve();
  return { n, tags: ["t" + n, "u" + n] };
}

async function fail18(msg: string): Promise<Error> {
  await Promise.resolve();
  return new Error(msg);
}

async function pick18(k: number): Promise<string> {
  if ((await num18(k)) > 2) {
    return "big";
  } else if ((await num18(k)) === 2) {
    return "two";
  }
  switch (await num18(k)) {
    case 0:
      return "zero";
    case 1:
      throw await fail18("one is not allowed");
    default:
      return "negative";
  }
}

async function main18(): Promise<void> {
  const parts: string[] = [];
  for (let i = await num18(0); i < 4; i++) {
    try {
      parts.push(await pick18(i));
    } catch (e) {
      parts.push(e instanceof Error ? e.message : "?");
    }
  }
  console.log(parts.join(","));
  console.log((await rec18(3)).n, (await rec18(4)).tags.join("/"), (await rec18(5)).tags[await num18(1)]);
  const list = [10, 20, 30];
  console.log(list[await num18(2)], list.indexOf(await num18(20)), [await num18(1), await num18(2)].length);
  const text = "abc".repeat(await num18(2)).toUpperCase();
  console.log(text, typeof (await num18(1)), -(await num18(5)), !(await num18(0)));
  let counter = 0;
  const bump = async (): Promise<number> => {
    counter++;
    return counter;
  };
  const a = (await bump()) * 10 + (await bump());
  console.log(a, counter);
  const obj: Rec18 = await rec18(1);
  obj.n = await num18(9);
  obj.tags[0] = "x" + (await num18(8));
  console.log(obj.n, obj.tags.join(","));
  for (const v of [await num18(1), await num18(2)]) {
    console.log("item", v);
  }
}

main18();
