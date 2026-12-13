// An object literal returned from a function, with a generic async method
// that captures a mutable local, next to an arrow-valued property.
type Key = "a" | "b";
interface ResultByKey { a: number; b: string }
type Result<K extends Key> =
  | { ok: true; data: ResultByKey[K] }
  | { ok: false; error: { message: string; code: number } };

interface Summary { status: number; message: string }

function summarize<K extends Key>(r: Result<K>): Summary {
  if (r.ok) return { status: 200, message: "ok" };
  return { status: r.error.code, message: r.error.message };
}

function failures() {
  let last: Summary | null = null;
  return {
    async observe<K extends Key>(request: Promise<Result<K>>): Promise<Result<K>> {
      const result = await request;
      if (!result.ok) last = summarize(result);
      return result;
    },
    last: (): Summary | null => last,
  };
}

async function main() {
  const f = failures();
  console.log(JSON.stringify(f.last()));
  const a = await f.observe<"a">(Promise.resolve({ ok: true, data: 1 }));
  console.log(a.ok, JSON.stringify(f.last()));
  const b = await f.observe<"b">(Promise.resolve({ ok: false, error: { message: "nope", code: 404 } }));
  console.log(b.ok, JSON.stringify(f.last()));
  const c = await f.observe(Promise.resolve<Result<"b">>({ ok: true, data: "x" }));
  if (c.ok) console.log(c.data.length);
}
main();
