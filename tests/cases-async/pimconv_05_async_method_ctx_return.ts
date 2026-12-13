// pi providers/amazon-bedrock.ts / google-vertex.ts: an async arrow in an object literal typed by an interface method
// `resolve(input): Promise<AuthResult | undefined>`; its own inferred return type is a union of object literal types
interface ModelAuth { apiKey?: string; headers?: Record<string, string> }
interface AuthResult { auth: ModelAuth; env?: Record<string, string>; source?: string }
interface Credential { key?: string; env?: Record<string, string> }
interface ApiKeyAuth {
  name: string;
  resolve(input: { credential?: Credential; vars: Record<string, string | undefined> }): Promise<AuthResult | undefined>;
}

const auth: ApiKeyAuth = {
  name: "demo",
  resolve: async ({ credential, vars }) => {
    const env = async (name: string) => {
      await Promise.resolve();
      return vars[name];
    };
    if (credential?.key) {
      return { auth: { apiKey: credential.key }, env: credential.env, source: "stored credential" };
    }
    if (await env("TOKEN")) return { auth: {}, source: "TOKEN" };
    if (credential?.env?.PROFILE ?? (await env("PROFILE"))) {
      return { auth: {}, env: credential?.env, source: credential?.env?.PROFILE ? "stored credential" : "PROFILE" };
    }
    return undefined;
  },
};

async function main(): Promise<void> {
  const show = (r: AuthResult | undefined) =>
    console.log(r === undefined ? "none" : `${r.source} key=${r.auth.apiKey} env=${JSON.stringify(r.env)}`);
  show(await auth.resolve({ credential: { key: "k1", env: { A: "1" } }, vars: {} }));
  show(await auth.resolve({ vars: { TOKEN: "t" } }));
  show(await auth.resolve({ credential: { env: { PROFILE: "p" } }, vars: {} }));
  show(await auth.resolve({ vars: { PROFILE: "x" } }));
  show(await auth.resolve({ vars: {} }));
}
main();
