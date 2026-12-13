import { setTimeout as sleep, setImmediate as imm } from "node:timers/promises";
async function main(): Promise<void> {
  const ac = new AbortController();
  ac.abort("why");
  await imm(1, { signal: ac.signal }).catch((e: any) => console.log(e.name, e.code, e.message, e.cause));
  const ac2 = new AbortController();
  const p = imm(2, { signal: ac2.signal }).catch((e: any) => console.log("imm aborted", e.cause === undefined ? "undef" : String(e.cause.name)));
  ac2.abort();
  await p;
  try { await sleep(1, 1, { signal: 5 as any }); } catch (e: any) { console.log(e.code, e.message); }
  console.log(await sleep(1, "v", { signal: new AbortController().signal }));
}
main();
