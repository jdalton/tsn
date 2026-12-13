// Destructuring a property typed `never` (only ever undefined) out of an options object, next to a rest binding (openai's
// AzureOpenAI constructor: `{ dataResidency, ...opts } = {}` with `dataResidency?: never`).
interface ClientOptions { apiKey?: string; baseURL?: string; dataResidency?: string; timeout?: number }
interface AzureOptions extends Omit<ClientOptions, "dataResidency"> { endpoint?: string; dataResidency?: never }
function assertNoDataResidency(value: unknown, who: string): void {
  if (value !== undefined) throw new Error(`${who} does not support dataResidency`);
}
class Azure {
  readonly endpoint: string;
  readonly rest: string;
  constructor({ endpoint = "https://e", dataResidency, ...opts }: AzureOptions = {}) {
    assertNoDataResidency(dataResidency, "Azure");
    this.endpoint = endpoint;
    this.rest = JSON.stringify(opts) + " " + typeof dataResidency;
  }
}
function plain(o: AzureOptions): string {
  const { dataResidency, apiKey } = o;
  return `${apiKey} ${dataResidency === undefined}`;
}
console.log(new Azure().rest, new Azure({ apiKey: "k", timeout: 5 }).rest, new Azure({ endpoint: "x" }).endpoint);
console.log(plain({ apiKey: "a" }));
interface DictOptions { [key: string]: unknown; dataResidency?: never; endpoint?: string }
function fromDict({ endpoint, dataResidency, ...rest }: DictOptions = {}): string {
  assertNoDataResidency(dataResidency, "Dict");
  return `${endpoint} ${Object.keys(rest).join("|")} ${dataResidency}`;
}
const keys = ["a", "b"];
const d: DictOptions = {};
for (const k of keys) d[k] = k.length;
console.log(fromDict(d), fromDict({ endpoint: "e" }), fromDict());
