// RegExp.test / exec with a non-string argument: JS converts it with ToString (pi-tui's markdown.ts tests marked's Generic
// token text, typed any)
interface Generic { type: string; [k: string]: any }
const toks: Generic[] = [{ type: "text", text: " lead" }, { type: "text", text: "x" }, { type: "text", text: 5 }, { type: "text" }];
for (const t of toks) console.log(/^[ \t]/.test(t.text), /^\d$/.test(t.text), /undef/.test(t.text));
const n: number = 42;
console.log(/^4/.test(n as any), /4(2)/.exec(t2(n))?.[1]);
function t2(x: unknown): any { return x; }
