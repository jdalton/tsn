// `const TIMED_OUT = Symbol("timed out")`, Promise.race at :176; 29 Promise.race sites). The result type is `T | typeof TIMED_OUT`.
const TIMED_OUT = Symbol("timed out");
type Probe = { key: string } | null;
function withDeadline<T>(p: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  return Promise.race([p, deadline]).finally(() => clearTimeout(timer));
}
async function main() {
  const fast = await withDeadline(Promise.resolve<Probe>({ key: "k" }), 50);
  const slow = await withDeadline(new Promise<Probe>((r) => setTimeout(() => r(null), 200)), 10);
  console.log(fast === TIMED_OUT ? "timeout" : fast?.key, slow === TIMED_OUT ? "timeout" : "value", typeof slow, String(TIMED_OUT), TIMED_OUT.description);
  const m = new Map<unknown, string>([[TIMED_OUT, "t"]]);
  console.log(m.get(TIMED_OUT), m.get(Symbol("timed out")) ?? "other symbol");
}
main();
