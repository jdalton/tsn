// A program that may reach the global object by a computed name keeps every built-in group (src/compile.rs dyn_global).
const g: any = globalThis;
const names = ["Reg", "Da", "JS"].map((p, i) => p + ["Exp", "te", "ON"][i]);
for (const n of names) console.log(n, typeof g[n]);
const R = g[names[0]];
console.log(new R("b+").exec("abbbc")[0], g[names[2]].stringify({ k: [1, "2"] }), typeof new g[names[1]](0).getTime());
console.log(("x" as any)["nor" + "malize"]("NFC"));
