// credentialSource.ts CREDENTIAL_SOURCE_RESOLVERS): each arrow's own inferred result (`{ kind: "file"; path }[]` from a literal or a
// .map) must take the declared `Part[] | null` representation.
type Part =
  | { kind: "file"; path: string }
  | { kind: "dir"; path: string; entries: "all" | "json_files" }
  | { kind: "keychain"; service: string };

interface Ctx {
  home: string;
  mac: boolean;
  skip: boolean;
}

const RESOLVERS: Readonly<Record<string, (ctx: Ctx) => Part[] | null>> = {
  a: (ctx) => {
    if (ctx.skip) return null;
    const file: Part = { kind: "file", path: ctx.home + "/.a/creds.json" };
    return ctx.mac ? [{ kind: "keychain", service: "a-svc" }, file] : [file];
  },
  b: (ctx) => [{ kind: "file", path: ctx.home + "/.b/auth.json" }],
  c: (ctx) => [{ kind: "dir", path: ctx.home + "/.c", entries: "json_files" }],
  d: (ctx) => ["x.json", ".env"].map((name) => ({ kind: "file" as const, path: ctx.home + "/.d/" + name })),
};

for (const k of Object.keys(RESOLVERS)) {
  for (const ctx of [{ home: "/h", mac: false, skip: false }, { home: "/m", mac: true, skip: false }, { home: "/s", mac: false, skip: true }]) {
    console.log(k, JSON.stringify(RESOLVERS[k](ctx)));
  }
}
