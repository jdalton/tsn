const toks: any[] = [{ type: "text", raw: "a" }, { type: "space", raw: "", n: 1 }];
const last = toks.at(-1);
last.raw += "\n";
last.n += 2;
toks[0].raw += "b" + 1;
const r = (last.extra += "x");
console.log(JSON.stringify(toks), r);
