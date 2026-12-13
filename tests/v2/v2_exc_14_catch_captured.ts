export {};
// a catch binding captured by a closure (sync, async, generator, async generator): its cell is made in the handler,
// a fresh one per entry (cases-node/m2g_fwd_box_listener; found by w-v2opt's LIR verifier)
const later: (() => void)[] = [];
function check(p: number): void { if (p < 0) throw new Error("negative " + p); }

async function run(p: number): Promise<string> {
  try {
    await Promise.resolve();
    check(p);
    return "ok";
  } catch (err) {
    later.push(() => console.log("async saw", (err as Error).message));
    return "caught";
  }
}

function sync(p: number): () => string {
  try {
    check(p);
    return () => "none";
  } catch (err) {
    return () => (err as Error).message;
  }
}

function* gen(ps: number[]): Generator<() => string> {
  for (const p of ps) {
    try {
      check(p);
    } catch (e) {
      yield () => "gen " + (e as Error).message;
    }
  }
}

async function* agen(ps: number[]): AsyncGenerator<() => string> {
  for (const p of ps) {
    try {
      await null;
      check(p);
    } catch (e) {
      const f = () => "agen " + (e as Error).message;
      e = new Error("reassigned");   // the closure sees the binding, not the first value
      yield f;
    }
  }
}

// a fresh binding per catch entry: closures made in different entries keep their own exception
const fs: (() => string)[] = [];
for (let i = 0; i < 3; i++) {
  try { check(-i - 1); } catch (x) { fs.push(() => (x as Error).message); }
}

async function main(): Promise<void> {
  console.log(await run(1), await run(-2));
  console.log(sync(1)(), sync(-3)());
  for (const f of gen([1, -4, 2, -5])) console.log(f());
  for await (const f of agen([-6, 3, -7])) console.log(f());
  console.log(fs.map((f) => f()).join(" | "));
  for (const f of later) f();
}
main();
