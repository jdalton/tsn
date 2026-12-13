export {};
// process.env is Node's proxy over the process environment (not a snapshot): a write or a delete reaches the C environment
// (setenv / unsetenv), so getenv, a child process's environment and the console's color decision (FORCE_COLOR ->
// util.styleText / util.inspect colors) see it at once; a value is stored as String(value) (a Symbol throws TypeError, as
// in Node); a name setenv refuses ("" or one with "=") is not kept; `in`, Object.hasOwn, Object.keys, spread and for-in
// see the entries. Reads and mutations match Node 24 byte for byte.
import * as util from "node:util";
import { spawnSync } from "node:child_process";

function show(v: unknown): string {
  return JSON.stringify(v === undefined ? "undefined" : v);
}
function style(): string {
  return show(util.styleText(["bold", "green"], "PASS"));
}

const args = [...process.execArgv, ...process.argv.slice(1)];
const isChild = process.argv.includes("child");

if (isChild) {
  // reports what this process's own environment (its C environ at startup) holds: what the parent set, String()ed, minus
  // what it deleted
  console.log(JSON.stringify([
    process.env.V2_ENV_ONE, process.env.V2_ENV_TWO, process.env.V2_ENV_NUM, typeof process.env.V2_ENV_NUM,
    Object.keys(process.env).includes("V2_ENV_ONE"), "V2_ENV_TWO" in process.env,
  ]));
} else {
  // a clean color decision, whatever the environment of the test run is
  delete process.env.FORCE_COLOR;
  delete process.env.NO_COLOR;
  delete process.env.NODE_DISABLE_COLORS;
  console.log("plain:", style());

  process.env.FORCE_COLOR = "1";
  console.log("FORCE_COLOR=1:", style(), show(process.env.FORCE_COLOR), "in env:", "FORCE_COLOR" in process.env,
    "own:", Object.hasOwn(process.env, "FORCE_COLOR"), "keys:", Object.keys(process.env).includes("FORCE_COLOR"));
  delete process.env.FORCE_COLOR;
  console.log("after delete:", style(), show(process.env.FORCE_COLOR), "in env:", "FORCE_COLOR" in process.env);

  // FORCE_COLOR outranks NO_COLOR / NODE_DISABLE_COLORS (Node: the console colors again), and removing it brings the
  // disabled decision back
  process.env.NO_COLOR = "1";
  console.log("NO_COLOR=1:", style());
  process.env.FORCE_COLOR = "0";
  console.log("NO_COLOR + FORCE_COLOR=0:", style());
  delete process.env.FORCE_COLOR;
  process.env.FORCE_COLOR = "1";
  console.log("NO_COLOR + FORCE_COLOR=1:", style());
  delete process.env.FORCE_COLOR;
  delete process.env.NO_COLOR;
  console.log("cleared:", style());

  // values: String(value) (numbers, booleans, null, an object's toString); a Symbol is a TypeError
  process.env.V2_ENV_NUM = 42 as unknown as string;
  process.env.V2_ENV_BOOL = true as unknown as string;
  process.env.V2_ENV_NULL = null as unknown as string;
  process.env.V2_ENV_OBJ = { toString: () => "obj" } as unknown as string;
  console.log("values:", show(process.env.V2_ENV_NUM), typeof process.env.V2_ENV_NUM, show(process.env.V2_ENV_BOOL),
    typeof process.env.V2_ENV_BOOL, show(process.env.V2_ENV_NULL), show(process.env.V2_ENV_OBJ));
  try {
    process.env.V2_ENV_SYM = Symbol("s") as unknown as string;
    console.log("symbol: set");
  } catch (e) {
    const err = e as Error;
    console.log("symbol:", err.constructor.name, err.message);
  }

  // names the environment cannot hold: not kept, as in Node
  process.env[""] = "empty";
  process.env["A=B"] = "eq";
  console.log("invalid names:", show(process.env[""]), show(process.env["A=B"]), Object.keys(process.env).includes("A=B"));

  // child processes: what setenv reached, what unsetenv removed (spawned without an env option: the child inherits this
  // process's environment)
  process.env.V2_ENV_ONE = "one";
  process.env.V2_ENV_NUM = 42 as unknown as string;
  const set = spawnSync(process.execPath, [...args, "child"], { encoding: "utf8", timeout: 15000 });
  console.log("child:", set.status, set.stdout.trim(), show(set.stderr.trim()));
  delete process.env.V2_ENV_ONE;
  process.env.V2_ENV_TWO = "two";
  const deleted = spawnSync(process.execPath, [...args, "child"], { encoding: "utf8", timeout: 15000 });
  console.log("child 2:", deleted.status, deleted.stdout.trim(), show(deleted.stderr.trim()));

  // deletion and iteration of the rest
  for (const k of Object.keys(process.env)) if (k.startsWith("V2_ENV_")) delete process.env[k];
  const keys = Object.keys(process.env).filter((k) => k.startsWith("V2_ENV_"));
  const spread = { ...process.env };
  let seen = 0;
  for (const k in process.env) if (k.startsWith("V2_ENV_")) seen++;
  console.log("cleaned:", JSON.stringify(keys), "V2_ENV_TWO" in spread, seen, show(process.env.V2_ENV_TWO));
  // (a for-in over process.env includes the inherited enumerable names of Object.prototype, as in Node)
  console.log("toString reachable:", typeof process.env.toString, "hasOwn toString:", Object.hasOwn(process.env, "toString"));
}
