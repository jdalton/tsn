// pi mcp/src/config-schema.ts: property maps declared `satisfies Properties` (values are plain schemas or opt() class instances) spread
// together into the argument of obj<const P extends Properties>(properties: P, options). (No key enumeration here: that is a separate gap.)
type Schema = { readonly type?: string; readonly description?: string; readonly [k: string]: unknown };
class Optional<S extends Schema = Schema> {
  readonly schema: S;
  constructor(schema: S) { this.schema = schema; }
}
function opt<S extends Schema>(schema: S): Optional<S> { return new Optional(schema); }
function str(options: { description?: string; pattern?: string } = {}): Schema { return { type: "string", ...options }; }
function bool(options: { description?: string; default?: boolean } = {}): Schema { return { type: "boolean", ...options }; }
function arr(items: Schema, options: { description?: string } = {}): Schema { return { type: "array", items, ...options }; }
type Properties = { readonly [name: string]: Schema | Optional };
function obj<const P extends Properties>(properties: P, options: { readonly description?: string } = {}): { properties: P; description?: string } {
  return { properties, ...options };
}
function show(name: string, p: Schema | Optional): string {
  return p instanceof Optional ? `${name}?=${p.schema.type}` : `${name}=${p.type}`;
}
const base = {
  description: opt(str({ description: "What the server offers." })),
  enabled: opt(bool({ description: "Set to false to skip.", default: true })),
} satisfies Properties;
const stdio = {
  command: str({ description: "One executable." }),
  args: opt(arr(str(), { description: "Arguments." })),
  cwd: opt(str({ description: "Working directory." })),
} satisfies Properties;
const http = {
  url: str({ pattern: "^https?://", description: "Endpoint." }),
  headers: opt(str({ description: "Headers." })),
} satisfies Properties;
const Stdio = obj({ ...stdio, ...base }, { description: "A local server." });
const Http = obj({ ...http, ...base }, { description: "A remote server." });
console.log(Stdio.description, show("command", Stdio.properties.command), show("args", Stdio.properties.args), show("cwd", Stdio.properties.cwd), show("description", Stdio.properties.description), show("enabled", Stdio.properties.enabled));
console.log(Http.description, show("url", Http.properties.url), show("headers", Http.properties.headers), show("description", Http.properties.description));
