// Modules for globals are loaded only for code that can read the global (src/nodelib.rs mentions_in; REPORT-v2size §2):
// a member named `fetch`, a type 'fetch' and a file's own `function fetch` are not the global; Blob.prototype.stream still works
// without fetch or stream/web in the program (internal/blob_stream.ts, on demand).
type Op = "get" | "fetch";
class Store {
  fetch(k: string): string { return "cached:" + k; }
}
function fetch(tag: string): string { return "<" + tag + ">"; }
const op: Op = "fetch";
const status = { fetch: op };
console.log(new Store().fetch("a"), fetch("b"), status.fetch);
async function main(): Promise<void> {
  const b = new Blob(["ab", "", "cd"]);
  const r = (b.stream() as any).getReader();
  const parts: string[] = [];
  for (;;) {
    const x = await r.read();
    if (x.done) break;
    parts.push(new TextDecoder().decode(x.value));
  }
  console.log(parts.join("|"), b.size);
}
main();
export {};
