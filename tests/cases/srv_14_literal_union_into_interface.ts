// artifact/_format.ts examples): the checker gives the literal a new type every time it is asked, so each pass grouped the union anew,
// the merge with ConsoleError never settled and the conversion stayed unsupported (see codegen/littype.rs, codegen/grpsame.rs).
interface ConsoleError { message: string; source: string | null; line: number | null }
interface Findings { consoleErrors: ConsoleError[]; blank: boolean }
interface CheckResp { id: string; findings: Findings | null }
const found = {
  consoleErrors: [
    { message: "Uncaught TypeError", source: "app.js", line: 42 },
    { message: "Failed to load", source: null, line: null },
  ],
  blank: false,
};
const ex: CheckResp = { id: "chk", findings: found };
function show(r: CheckResp): string {
  return (r.findings?.consoleErrors ?? []).map((e) => `${e.message}@${e.source ?? "-"}:${e.line ?? "?"}`).join("; ");
}
console.log(show(ex));
console.log(JSON.stringify(found));
found.consoleErrors[1].message = "changed"; // the same objects behind ex.findings
console.log(show(ex));
console.log(JSON.stringify(ex));
