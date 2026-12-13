// A mapped object type (tentative field order) whose only literal writes conditional spreads between its plain fields:
// the runtime key order is the literal's, with the spread fields in place (JSON.stringify / Object.keys must match Node).
type Keys = { output: string; truncated: boolean; path?: string; error?: string; code: number; secs: number };
type Out = { [K in keyof Keys]: Keys[K] };
function run(saved: boolean, failed: boolean): Out {
  const r: Out = {
    output: "x",
    truncated: saved || failed,
    ...(saved ? { path: "/tmp/p" } : {}),
    ...(failed ? { error: "boom" } : {}),
    code: 3,
    secs: 1.5,
  };
  return r;
}
for (const [s, f] of [[false, false], [true, false], [false, true], [true, true]] as const) {
  const o = run(s, f);
  console.log(JSON.stringify(o), Object.keys(o).join(","));
}
