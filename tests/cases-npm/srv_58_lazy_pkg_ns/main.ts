// `let undiciModule: Promise<typeof import("undici")> | undefined; function loadUndici() { return (undiciModule ??= import("undici")); }`).
let semverModule: Promise<typeof import("semver")> | undefined;
function loadSemver(): Promise<typeof import("semver")> {
  return (semverModule ??= import("semver"));
}

async function check(v: string): Promise<string> {
  const { valid } = await loadSemver();
  return `${v}: ${valid(v)}`;
}

async function main(): Promise<void> {
  console.log(await check("1.2.3"));
  console.log(await check("x"));
  const a = loadSemver();
  const b = loadSemver();
  console.log(a === b, (await a).valid("2.0.0"));
}
main().catch((e) => console.log("error", e));
