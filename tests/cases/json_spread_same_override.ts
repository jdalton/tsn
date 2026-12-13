// A literal that spreads an object of its own type and then overrides its last (optional) field (pi's auth resolve:
// `{ ...stored, env: { ...stored.env, ...overrides.env } }` with stored a union variant): the keys follow the source's order,
// and the overridden last field stays last whether or not the source had it.
type Env = Record<string, string>;
interface ApiKeyCred { type: "api_key"; key?: string; env?: Env; }
interface OAuthCred { type: "oauth"; refresh: string; access: string; expires: number; }
type Cred = ApiKeyCred | OAuthCred;
const out: string[] = [];
function use(c: ApiKeyCred | undefined): void { out.push(JSON.stringify(c)); }
function store(c: Cred): void { out.push(JSON.stringify(c)); }
function resolve(stored: Cred | undefined, overEnv: Env | undefined): void {
  if (!stored) return use(undefined);
  if (stored.type === "api_key") {
    const credential = overEnv ? { ...stored, env: { ...stored.env, ...overEnv } } : stored;
    use(credential);
    store(credential);
  } else store(stored);
}
resolve({ type: "api_key", key: "k" }, { A: "1" });
resolve({ type: "api_key", key: "k", env: { B: "2" } }, { A: "1" });
resolve({ type: "api_key", env: { B: "2" } }, undefined);
resolve({ type: "oauth", refresh: "r", access: "a", expires: 3 }, { A: "1" });
const parsed = JSON.parse('{"type":"api_key","key":"z"}') as Cred;
resolve(parsed, { C: "3" });
console.log(out.join("\n"));
