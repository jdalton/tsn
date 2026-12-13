// globalThis.process / (globalThis as { process?: ... }).process is the real process (pi's auth/context.ts reads env this way so it also runs in browsers).
function getProcessEnv(): Record<string, string | undefined> | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env;
}
function envOf(name: string): string | undefined {
  const value = getProcessEnv()?.[name];
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}
console.log(envOf("HOME") === process.env.HOME, envOf("HOME") !== undefined);
console.log(envOf("TSN_GT_SURELY_UNSET"));
console.log(globalThis.process.env["HOME"] === process.env.HOME);
const argv = (globalThis as { process?: { argv: string[] } }).process!.argv;
console.log(argv.length > 0);
