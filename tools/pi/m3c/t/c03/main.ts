// A symbol-keyed optional member read through a Pick of a class (a name-dispatched object type): the class has no such member,
// so it reads undefined (openai realtime-credentials.ts: `client[realtimeCacheContext] ?? cacheContext` with client an OpenAI instance).
const K = Symbol.for("m3c.ctx");
interface Ctx {
  run: (x: number) => number;
}
class Client {
  apiKey: string;
  other = 1;
  constructor(k: string) {
    this.apiKey = k;
  }
  callKey(): string {
    return "k:" + this.apiKey;
  }
}
type CC = Pick<Client, "apiKey"> & { [K]?: Ctx };
let fallback: Ctx | undefined;
function use(c: CC & Pick<Client, "callKey">): string {
  const ctx = c[K] ?? fallback;
  return (ctx ? "ctx " + ctx.run(2) : "none") + " " + c.apiKey + " " + c.callKey();
}
console.log(use(new Client("a")));
fallback = { run: (x) => x * 10 };
console.log(use(new Client("b")));
function plain(c: CC): string {
  const ctx = c[K];
  return (ctx ? "ctx " + ctx.run(3) : "none") + " " + c.apiKey;
}
console.log(plain({ apiKey: "lit2" }));
console.log(plain(new Client("c")));
