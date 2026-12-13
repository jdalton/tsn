// Test process.env: read environment variables with defaults, then rewrite and delete before reading again to assemble a runtime configuration.
interface Config {
  host: string;
  port: number;
  debug: boolean;
}

function load(): Config {
  const host = process.env.TSN_TEST_HOST ?? "localhost";
  const portText = process.env.TSN_TEST_PORT;
  const port = portText === undefined ? 8080 : Number(portText);
  const debug = process.env.TSN_TEST_DEBUG === "1";
  return { host: host, port: port, debug: debug };
}

const a = load();
console.log(a.host, a.port, a.debug);
process.env.TSN_TEST_HOST = "example.org";
process.env.TSN_TEST_PORT = "9000";
process.env["TSN_TEST_DEBUG"] = "1";
const b = load();
console.log(b.host, b.port, b.debug);
delete process.env.TSN_TEST_PORT;
const c = load();
console.log(c.host, c.port, c.debug);
console.log(process.env.TSN_TEST_PORT === undefined, process.env.TSN_TEST_NEVER_SET === undefined);
console.log("TSN_TEST_HOST" in process.env, "TSN_TEST_PORT" in process.env);
const pathVar = process.env.PATH;
console.log(pathVar !== undefined);
if (pathVar !== undefined) console.log(pathVar.length > 0, pathVar.split(":").length > 0);
let mine = 0;
for (const key of Object.keys(process.env)) {
  if (key.startsWith("TSN_TEST_")) mine++;
}
console.log("my vars " + mine);
const home = process.env.HOME || "/nonexistent";
console.log(home.startsWith("/"));
