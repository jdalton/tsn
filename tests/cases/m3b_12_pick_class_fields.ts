// A selection of only fields of a program class (Pick<Client, "apiKey">; openai realtime-credentials.ts DeferredAPIKeyCache.client)
// holds the class's instances themselves: reads see later writes, identity is kept; object literals of it work too.
class Client {
  apiKey: string | null = "k1";
  other = 1;
  callKey(cb: (k: string | null) => void): boolean { cb("k2"); this.apiKey = "k3"; return true; }
}
interface KeyCache { client: Pick<Client, "apiKey">; commit: () => string | null }
type Cred = Pick<Client, "apiKey"> & { tag?: string };
function peek(c: Pick<Client, "apiKey">): string | null { return c.apiKey; }
function resolve(client: Cred & Pick<Client, "callKey">): KeyCache {
  let got: string | null | undefined;
  const cache: KeyCache = { client, commit: () => (got === undefined ? client.apiKey : got) };
  client.callKey((k) => { got = k; });
  console.log(peek(client), cache.client.apiKey, cache.client === client);
  return cache;
}
const c = new Client();
const r = resolve(c);
c.apiKey = "k4";
console.log(r.client.apiKey, r.commit(), peek(c));
const lit: Pick<Client, "apiKey"> = { apiKey: "lit" };
console.log(peek(lit));
const both: Pick<Client, "apiKey">[] = [c, lit, { apiKey: null }];
console.log(both.map((x) => x.apiKey).join("|"));
