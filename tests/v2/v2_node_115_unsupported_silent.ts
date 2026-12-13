export {};
// A built-in v2 refuses ("not supported yet") is an ordinary catchable Error with code ERR_TSN_UNSUPPORTED, and by itself it
// prints nothing: a library's probe of an optional feature (`try { … } catch {}`) must not write to stderr, or every
// program using it prints lines Node never prints. Asked to, the runtime still says where it refused: TSN_TRACE_UNSUPPORTED=1
// prints the line once per operation, TSN_V2_UNSUPPORTED_STACK=1 the line and the JavaScript stack. Uncaught, the error
// prints like any other (message + code + stack).
//= silent, no debug env: 0 "caught Error \"ERR_TSN_UNSUPPORTED\" \"v2: async_hooks.createHook not supported yet\"" ""
//= stack: 0 true true
//= trace: 0 true false
//= uncaught: 1 "" true
//= caught true true true true
import { createHook } from "node:async_hooks";
import { spawnSync } from "node:child_process";

const MODE = process.env.V2_UNSUP_CHILD;

if (MODE !== undefined) {
  if (MODE === "uncaught") {
    (createHook as (o: unknown) => void)({});   // no catch: the program stops with this error
    console.log("unreachable");
  } else {
    try {
      (createHook as (o: unknown) => void)({});
      console.log("no throw");
    } catch (e) {
      const err = e as Error & { code?: string };
      console.log("caught", err.constructor.name, JSON.stringify(err.code), JSON.stringify(err.message));
    }
  }
} else {
  const args = [...process.execArgv, ...process.argv.slice(1)];
  // the child's environment without the two debug variables (the run of this test may set neither, but a machine's may)
  function childEnv(extra: Record<string, string>): Record<string, string> {
    const e: Record<string, string> = {};
    for (const k of Object.keys(process.env)) {
      const v = process.env[k];
      if (v !== undefined && k !== "TSN_V2_UNSUPPORTED_STACK" && k !== "TSN_TRACE_UNSUPPORTED" && k !== "V2_UNSUP_CHILD") e[k] = v;
    }
    for (const k of Object.keys(extra)) e[k] = extra[k];
    return e;
  }
  function run(extra: Record<string, string>): any {
    return spawnSync(process.execPath, args, { env: childEnv(extra), encoding: "utf8", timeout: 15000 });
  }

  // the probe itself: a caught refusal, and nothing on stderr
  const plain = run({ V2_UNSUP_CHILD: "catch" });
  console.log("silent, no debug env:", plain.status, JSON.stringify(plain.stdout.trim()), JSON.stringify(plain.stderr));

  // TSN_V2_UNSUPPORTED_STACK=1: the line and the stack where it refused (unchanged behavior)
  const stack = run({ V2_UNSUP_CHILD: "catch", TSN_V2_UNSUPPORTED_STACK: "1" });
  console.log("stack:", stack.status, stack.stderr.includes("v2: async_hooks.createHook not supported yet"),
    stack.stderr.includes("v2: refused at:"));

  // TSN_TRACE_UNSUPPORTED=1: the line alone
  const trace = run({ V2_UNSUP_CHILD: "catch", TSN_TRACE_UNSUPPORTED: "1" });
  console.log("trace:", trace.status, trace.stderr.includes("v2: async_hooks.createHook not supported yet"),
    trace.stderr.includes("v2: refused at:"));

  // uncaught: the message and the code reach the uncaught-exception report
  const uncaught = run({ V2_UNSUP_CHILD: "uncaught" });
  console.log("uncaught:", uncaught.status, JSON.stringify(uncaught.stdout.trim()),
    uncaught.stderr.includes("v2: async_hooks.createHook not supported yet") && uncaught.stderr.includes("ERR_TSN_UNSUPPORTED"));

  console.log("caught", MODE === undefined, plain.stdout.includes("ERR_TSN_UNSUPPORTED"), plain.stdout.includes("Error"),
    plain.stdout.includes("not supported yet"));
}
