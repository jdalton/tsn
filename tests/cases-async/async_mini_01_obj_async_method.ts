// async methods written in an object literal used as an interface (mini-agent's tool table is written this way): await, throw, and use parameters in the method body
interface Result {
  output: string;
  isError: boolean;
}
interface Tool {
  name: string;
  run(args: Record<string, unknown>, scale: number): Promise<Result>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const echo: Tool = {
  name: "echo",
  async run(args, scale) {
    await wait(1);
    const v = args["text"];
    if (typeof v !== "string") throw new Error("text 不是字符串");
    return { output: v.repeat(scale), isError: false };
  },
};

const count: Tool = {
  name: "count",
  run(args) {
    return Promise.resolve({ output: String(Object.keys(args).length), isError: false });
  },
};

async function main(): Promise<void> {
  const tools: Tool[] = [echo, count];
  for (const t of tools) {
    const r = await t.run({ text: "ab", n: 1 }, 2);
    console.log(t.name, r.output, r.isError);
    try {
      await t.run({ text: 5 }, 1);
      console.log(t.name, "ok");
    } catch (e) {
      console.log(t.name, "threw", (e as Error).message);
    }
  }
}
main();
