// The same block-scoped name declared in a try block and in its catch block, each followed by an await
// (pi-agent's executePreparedToolCall: `const durationMs = elapsed(); …; await Promise.all(updateEvents);` in both)
async function run(fail: boolean): Promise<{ r: string; d: number }> {
  const updates: Promise<void>[] = [Promise.resolve()];
  let accepting = true;
  const t0 = 5;
  const elapsed = () => t0 * 2;
  try {
    if (fail) throw new Error("boom");
    const r = await Promise.resolve("ok");
    const durationMs = elapsed();
    accepting = false;
    await Promise.all(updates);
    return { r, d: durationMs };
  } catch (error) {
    const durationMs = elapsed() + 1;
    accepting = false;
    await Promise.all(updates);
    return { r: error instanceof Error ? error.message : String(error), d: durationMs };
  } finally {
    accepting = false;
  }
}
async function main(): Promise<void> {
  const a = await run(false);
  const b = await run(true);
  console.log(a.r, a.d, b.r, b.d);
}
main();
