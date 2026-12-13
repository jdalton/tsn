// Destructuring a field typed `?: never` (openai 7.59.0 azure.ts: AzureClientOptions forbids `dataResidency` with `dataResidency?: never`,
// the constructor destructures it to reject it at run time).
interface BaseOptions {
  apiKey?: string;
  dataResidency?: 'us' | 'eu';
  timeout?: number;
}
interface AzureOptions extends Omit<BaseOptions, 'dataResidency'> {
  dataResidency?: never;
  apiVersion?: string;
}
function assertNoDataResidency(v: unknown, who: string): void {
  if (v !== undefined) throw new Error(`${who} does not support dataResidency`);
}
class Azure {
  apiKey: string;
  rest: number;
  constructor({ apiKey = 'k0', apiVersion, dataResidency, ...opts }: AzureOptions = {}) {
    assertNoDataResidency(dataResidency, 'Azure');
    this.apiKey = apiKey + ':' + (apiVersion ?? 'none');
    this.rest = opts.timeout ?? -1;
    console.log(dataResidency === undefined, typeof dataResidency);
  }
}
const a = new Azure({ apiKey: 'x', apiVersion: '2024', timeout: 5 });
console.log(a.apiKey, a.rest);
const b = new Azure();
console.log(b.apiKey, b.rest);
