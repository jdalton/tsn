// Edge case: using this in a class's async methods, mutating fields, inheritance and overriding, async arrow functions capturing this.
function wait07(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

class Counter07 {
  count = 0;
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  async bump(by: number): Promise<number> {
    await wait07(0);
    this.count += by;
    return this.count;
  }
  async describe(): Promise<string> {
    const n = await this.bump(1);
    return this.name + "=" + n;
  }
  async runAll(steps: number[]): Promise<number> {
    const each = async (s: number): Promise<number> => {
      await wait07(0);
      return this.bump(s);
    };
    let last = 0;
    for (const s of steps) {
      last = await each(s);
    }
    return last;
  }
}

class Loud07 extends Counter07 {
  async describe(): Promise<string> {
    const base = await super.describe();
    return base.toUpperCase() + "!";
  }
  async bump(by: number): Promise<number> {
    const v = await super.bump(by * 2);
    return v;
  }
}

async function main07(): Promise<void> {
  const c = new Counter07("c");
  console.log(await c.bump(2), await c.describe(), await c.runAll([1, 2, 3]), c.count);
  const l: Counter07 = new Loud07("l");
  console.log(await l.describe(), await l.runAll([1, 1]), l.count);
  const both = await Promise.all([c.bump(1), l.bump(1), c.bump(1)]);
  console.log(both.join(","), c.count, l.count);
}

main07();
