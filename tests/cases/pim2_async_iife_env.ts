// An async arrow called on the spot inside a Promise executor (pi's core/tools/grep.ts): the call only starts it, its frame keeps the
// closure's environment (here `resolve`) and resumes after the executor returned. The environment used to be allocated in the executor's
// region and read after the release (AddressSanitizer: SEGV in the check suite). A generator called on the spot keeps it the same way.
function runC(tag: string): Promise<string> {
  return new Promise((resolve) => {
    (async () => {
      const log: string[] = [tag];
      const onAbort = () => { log.push("abort"); };
      await Promise.resolve();
      onAbort();
      resolve(log.join(","));
    })();
  });
}
function firstTwo(base: number): number[] {
  const it = (function* () { let i = base; while (true) yield i++; })();
  const out: number[] = [];
  for (const v of it) { out.push(v * 10); if (out.length === 2) break; }
  return out;
}
async function main() {
  console.log(await runC("a"), await runC("b"));
  console.log(firstTwo(3).join(" "));
}
main();
