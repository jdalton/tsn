// `{ ...credentials, type: "oauth" }`: a union variant built from an object of another type plus the discriminant (pi's provider
// composer adapting an extension's OAuth login). Node keeps the source's key order and appends `type`; the output must too.
interface OAuthCredentials { refresh: string; access: string; expires: number; accountId?: string; }
interface ApiKeyCredential { type: "api_key"; key?: string; }
interface OAuthCredential { type: "oauth"; refresh: string; access: string; expires: number; accountId?: string; }
type Credential = ApiKeyCredential | OAuthCredential;
async function login(i: number): Promise<OAuthCredentials> {
  await Promise.resolve();
  return i ? { refresh: "r" + i, access: "a" + i, expires: i, accountId: "acc" } : { refresh: "r", access: "a", expires: 0 };
}
async function adapt(i: number): Promise<Credential> {
  const credential = await login(i);
  return { ...credential, type: "oauth" };
}
async function refresh(i: number): Promise<OAuthCredential> {
  return { ...(await login(i)), type: "oauth" };
}
async function main(): Promise<void> {
  const all: Credential[] = [await adapt(0), await adapt(1), await refresh(2), { type: "api_key", key: "k" }, { type: "oauth", refresh: "x", access: "y", expires: 9 }];
  for (const c of all) console.log(JSON.stringify(c));
  console.log(JSON.stringify({ list: all }));
}
void main();
