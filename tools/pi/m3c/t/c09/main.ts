// `x instanceof globalThis.Error` (openai client.ts:1797: `response instanceof globalThis.Error`)
class Resp {
  status = 200;
}
class MyErr extends Error {}
function castToError(e: any): Error {
  return e instanceof Error ? e : new Error(String(e));
}
async function get(fail: number): Promise<Resp> {
  if (fail === 1) throw new MyErr("boom");
  if (fail === 2) throw "str";
  return new Resp();
}
async function main() {
  for (const f of [0, 1, 2]) {
    const r = await get(f).catch(castToError);
    if (r instanceof globalThis.Error) {
      console.log("error", r.message, r instanceof MyErr);
    } else {
      console.log("ok", r.status);
    }
    const r2: Resp | Error = r;
    console.log(r2 instanceof globalThis.Error, r2 instanceof Error);
  }
}
main();
