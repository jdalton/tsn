// Optional keys added to an object after it was created go last, in assignment order (openai's ChatCompletionStream snapshot):
// JSON.stringify with a replacer function and Object.keys through an unknown view list them in that same per-object order.
type Req = { model: string; messages: string[]; tools?: string[]; response_format?: string; stream?: boolean };
type Ev = { kind: "a"; id: number; extra?: string; note?: string } | { kind: "b"; name: string };
function show(u: unknown): void {
  console.log(JSON.stringify(u));
  console.log(JSON.stringify(u, (k, v) => (typeof v === "string" ? v.toUpperCase() : v)));
  console.log(Object.keys(u as object).join(","));
}
function build(json: boolean, tools: boolean): Req {
  const r: Req = { model: "m", messages: ["hi"] };
  if (json) r.response_format = "json";
  if (tools) r.tools = ["t"];
  r.stream = true;
  return r;
}
show(build(true, true));
show(build(false, true));
show(build(true, false));
const e: Ev = { kind: "a", id: 1 };
if (e.kind === "a") {
  e.note = "n";
  e.extra = "x";
}
show(e);
show({ kind: "b", name: "z" } as Ev);
const typed: Req = build(false, false);
typed.tools = [];
console.log(JSON.stringify(typed));
