// Spreading a union of object types (`c ? { a, b } : {}`) into a dictionary: only the chosen kind's own keys, in its order;
// an optional property without a value is not a key, a required one holding undefined is.
type Auth = { apiKey: string | undefined; headers: Record<string, string> | undefined; env?: Record<string, string> } | { token?: string; region: string } | {};

function pick(kind: number, key?: string): Auth {
  if (kind === 0) return { apiKey: key, headers: key ? { "x-k": key } : undefined };
  if (kind === 1) return { token: key, region: "eu" };
  if (kind === 2) return { apiKey: key, headers: undefined, env: { A: "1" } };
  return {};
}

function build(kind: number, key?: string): Record<string, unknown> {
  const auth = pick(kind, key);
  return { model: "m", ...auth, maxTokens: 4 };
}

for (const k of [0, 1, 2, 3]) {
  const r = build(k, k % 2 === 0 ? "sk" : undefined);
  console.log(Object.keys(r).join(","), JSON.stringify(r));
}
console.log(Object.keys(build(1, "t")).join(","));
