// Spreading a union-typed value narrowed by control flow to one variant (pi's auth/resolve.ts): only that variant's fields are copied.
type Env = Record<string, string>;
interface ApiKeyCredential { type: "api_key"; key?: string; env?: Env; }
interface OAuthCredentials { refresh: string; access: string; expires: number; [key: string]: unknown; }
interface OAuthCredential extends OAuthCredentials { type: "oauth"; }
type Credential = ApiKeyCredential | OAuthCredential;

function pick(n: number): Credential | undefined {
  if (n === 0) return { type: "api_key", key: "k", env: { A: "1" } };
  if (n === 1) return { type: "oauth", refresh: "r", access: "a", expires: 5 };
  return undefined;
}
function run(n: number, hasOauth: boolean, over?: Env): void {
  const stored = pick(n);
  if (stored) {
    if (stored.type === "oauth" && hasOauth) { console.log("oauth", stored.access); return; }
    if (stored.type === "api_key") {
      const credential = over ? { ...stored, env: { ...stored.env, ...over } } : stored;
      console.log(credential.type, credential.key, JSON.stringify(credential.env));
      return;
    }
    console.log("none");
  }
}
run(0, true, { B: "2" });
run(0, true);
run(1, true);
run(1, false);
run(2, false);
function keys(n: number): void {
  const c = pick(n);
  if (c && c.type === "oauth") {
    console.log("skip");
    return;
  }
  if (c && "key" in c) {
    const copy = { ...c, extra: 1 };
    console.log(copy.type, copy.key, copy.extra, JSON.stringify(copy.env));
  }
}
keys(0);
keys(1);
