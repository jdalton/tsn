// agentHandoffProof.ts: `type Pending = { verifier; requestId?; challenge }`, read back from JSON, `pending.requestId = …`, then
// JSON.stringify; literals written as `{ verifier, challenge }` and `{ verifier, challenge, requestId }`): in Node the late field
// goes last, a struct enumerates in declaration order.
type Pending = { verifier: string; requestId?: string; challenge: string };

const files = new Map<string, string>();
function readPending(file: string): Pending | undefined {
  const text = files.get(file);
  if (text === undefined) return undefined;
  const value = JSON.parse(text) as Pending;
  if (value.requestId !== undefined && !/^r/.test(value.requestId)) return undefined;
  return value;
}
function writePending(file: string, value: Pending): void {
  files.set(file, JSON.stringify(value));
}

function step(file: string, verifier: string, challenge: string, got?: string): void {
  const pending = readPending(file);
  if (pending) {
    if (!pending.requestId && got) {
      pending.requestId = got;
      writePending(file, pending);
    }
    return;
  }
  writePending(file, { verifier, challenge });
  if (got) writePending(file, { verifier, challenge, requestId: got });
}
step("a", "v1", "c1");
console.log(files.get("a"));
step("a", "v1", "c1", "r1");
console.log(files.get("a"));
step("b", "v2", "c2", "r2");
console.log(files.get("b"));
