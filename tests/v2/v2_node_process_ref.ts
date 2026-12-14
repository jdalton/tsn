import proc, { ref, unref } from "node:process";

console.log("identity", ref === process.ref, unref === proc.unref, ref.length, unref.length);
for (const name of ["ref", "unref"] as const) {
  const dispatch = proc[name];
  const hook = Symbol.for("nodejs." + name);
  let calls = 0;
  const receiver: any = {
    [name]() { console.log(name, "method", this === receiver); calls++; return 7; },
    [hook]() { console.log(name, "symbol", this === receiver); calls++; return 8; },
  };
  Object.defineProperty(receiver[hook], "call", { value: null });
  console.log("result", dispatch(receiver));
  receiver[hook] = true;
  dispatch(receiver);
  receiver[hook] = false;
  dispatch(receiver);
  delete receiver[hook];
  dispatch(receiver);
  for (const arg of [null, undefined, {}, 2, "text"]) dispatch(arg);
  console.log("calls", calls);
  const marker = new Error("marker");
  const bad = Object.defineProperty({}, hook, { get() { throw marker; } });
  try { dispatch(bad); } catch (e) { console.log("getter", e === marker); }
  try { dispatch({ [name]() { throw marker; } }); } catch (e) { console.log("call", e === marker); }
}
