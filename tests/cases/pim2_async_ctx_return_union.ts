// pi's ApiKeyAuth (packages/ai/src/providers/amazon-bedrock.ts, google-vertex.ts): async arrows returning several object-literal
// shapes into method fields declared Promise<ApiKeyCredential> / Promise<AuthResult | undefined>, the credential interface also a
// member of a union, AuthResult stored as a dictionary (used to be TSN2011: function-field conversion f(Rd)P?G_… → f(Rd)P?Rd).
type ProviderEnv = Record<string, string>;
interface ApiKeyCredential { type: "api_key"; key?: string; env?: ProviderEnv }
interface OAuthCredential { type: "oauth"; refresh: string; access: string; expires: number }
type Credential = ApiKeyCredential | OAuthCredential;
interface ModelAuth { apiKey?: string; baseUrl?: string }
interface AuthResult { auth: ModelAuth; env?: ProviderEnv; source?: string }
interface Interaction { signal: AbortSignal; prompt(p: { type: "text" | "secret"; message: string }): Promise<string> }
interface Ctx { env(name: string): Promise<string | undefined> }
interface ApiKeyAuth {
  name: string;
  login?(interaction: Interaction): Promise<ApiKeyCredential>;
  resolve(input: { ctx: Ctx; credential?: ApiKeyCredential; signal: AbortSignal }): Promise<AuthResult | undefined>;
}
const bedrockAuth: ApiKeyAuth = {
  name: "AWS credentials or bearer token",
  login: async (interaction) => {
    interaction.signal.throwIfAborted();
    const method = await interaction.prompt({ type: "text", message: "method" });
    if (method === "bearer-token") return { type: "api_key", key: await interaction.prompt({ type: "secret", message: "token" }) };
    if (method === "aws-profile") return { type: "api_key", env: { AWS_PROFILE: await interaction.prompt({ type: "text", message: "profile" }) } };
    return { type: "api_key" };
  },
  resolve: async ({ ctx, credential, signal }) => {
    const env = async (name: string) => { signal.throwIfAborted(); return await ctx.env(name); };
    if (credential?.key) return { auth: { apiKey: credential.key }, env: credential.env, source: "stored credential" };
    if (await env("TOKEN")) return { auth: {}, source: "TOKEN" };
    if (credential?.env?.AWS_PROFILE ?? (await env("AWS_PROFILE")))
      return { auth: {}, env: credential?.env, source: credential?.env?.AWS_PROFILE ? "stored credential" : "AWS_PROFILE" };
    return undefined;
  },
};
const stored: Credential[] = [{ type: "api_key", key: "k" }, { type: "oauth", refresh: "r", access: "a", expires: 1 }, { type: "api_key", env: { AWS_PROFILE: "dev" } }];
function show(c: Credential): string { return c.type === "api_key" ? `key ${c.key ?? "-"} env ${JSON.stringify(c.env)}` : `oauth ${c.access}`; }
async function main() {
  const answers = ["bearer-token", "tok", "aws-profile", "dev", "chain"];
  const it: Interaction = { signal: new AbortController().signal, prompt: async (p) => { const a = answers.shift() ?? ""; console.log(`? ${p.message} -> ${a}`); return a; } };
  for (let i = 0; i < 3; i++) { const c = await bedrockAuth.login!(it); stored.push(c); console.log(show(c)); }
  const vars: Record<string, string> = { AWS_PROFILE: "prod" };
  const ctx: Ctx = { env: async (n) => (n in vars ? vars[n] : undefined) };
  for (const c of stored) {
    if (c.type !== "api_key") continue;
    const r = await bedrockAuth.resolve({ ctx, credential: c, signal: new AbortController().signal });
    console.log(bedrockAuth.name, r === undefined ? "none" : `${r.auth.apiKey ?? "-"} ${JSON.stringify(r.env)} ${r.source} [${Object.keys(r)}]`);
  }
  delete vars.AWS_PROFILE; vars.TOKEN = "t";
  const r = await bedrockAuth.resolve({ ctx, signal: new AbortController().signal });
  console.log(r?.source, stored.map(show).join("; "));
  // written out of declaration order and enumerated: AuthResult is stored as a dictionary (as in pi's whole program)
  const manual: AuthResult = { source: "manual", auth: { apiKey: "m" } };
  for (const k in manual) console.log(k, JSON.stringify(manual[k as keyof AuthResult]));
}
main();
