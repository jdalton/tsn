// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// Body-level runtime-unsupported (src/codegen/rtunsup.rs): a statement of a function body that cannot be compiled becomes a throw
// exactly where it would run; the function's other paths work, and the rest of the statement's block is never generated.
class P {
  a = 1;
}
function change(x: number, o: P, q: object): number {
  if (x > 1) {
    Object.setPrototypeOf(o, q);
    const after = x * 2;
    return after;
  }
  return x + 10;
}
console.log(change(1, new P(), {}));
try {
  console.log(change(5, new P(), {}));
} catch (e) {
  const err = e as Error;
  console.log(err instanceof Error, err.name, err.message.includes("Object.setPrototypeOf"), err.message.endsWith("(main.ts:10)"));
}
const run = (n: number) => {
  for (let i = 0; i < n; i++) {
    if (i === 2) Object.setPrototypeOf(new P(), {});
    console.log("i", i);
  }
};
try {
  run(4);
} catch (e) {
  console.log("loop stopped:", (e as Error).name);
}
async function fetchLater(flag: boolean): Promise<number> {
  const a = await Promise.resolve(1);
  if (flag) {
    const b = await Promise.resolve(Object.setPrototypeOf(new P(), {}));
    return a + (b ? 1 : 0);
  }
  const c = await Promise.resolve(2);
  return a + c;
}
fetchLater(false).then((v) => console.log("async", v));
fetchLater(true).then(
  (v) => console.log("async", v),
  (e) => console.log("async rejected", (e as Error).name),
);
