// The small function generated when new Promise<T>'s resolve must convert its argument, and the storage for regex literals, must not collide in name (they used to both be called tsn_rs<n>)
interface Result {
  output: string;
  isError: boolean;
}

function run(text: string): Promise<Result> {
  return new Promise<Result>((resolve) => {
    setTimeout(() => resolve({ output: text.replace(/\s+/g, "_"), isError: text.length === 0 }), 1);
  });
}

async function main(): Promise<void> {
  const r = await run("a  b c");
  console.log(r.output, r.isError, "x/y/".replace(/\/+$/, ""));
  const e = await run("");
  console.log(JSON.stringify(e));
}
main();
