// `{ ...src, key: f(src.key) }` with src a union variant whose optional `key` is not its last field: the key is surely present in src
// (an earlier return checked it), so it keeps its place and the output follows the declaration order (pi's auth storage read()).
type Env = Record<string, string>;
interface ApiKeyCred { type: "api_key"; key?: string; env?: Env; }
interface OAuthCred { type: "oauth"; refresh: string; access: string; expires: number; }
type Cred = ApiKeyCred | OAuthCred;
function resolveValue(k: string, env: Env | undefined): string { return env && env[k] ? env[k] : k.toUpperCase(); }
function read(c: Cred | undefined): Cred | undefined {
  if (!c) return undefined;
  if (c.type !== "api_key" || !c.key || c.key.startsWith("!")) return c;
  return { ...c, key: resolveValue(c.key, c.env) };
}
const data = JSON.parse('{"a":{"type":"api_key","key":"x","env":{"x":"y"}},"b":{"type":"api_key","key":"z"},"c":{"type":"oauth","refresh":"r","access":"a","expires":1}}') as Record<string, Cred>;
for (const k of ["a", "b", "c", "d"]) console.log(JSON.stringify(read(data[k])));
