export {};
// `var g = g || {}` names itself in its initializer: the scan for programs that replace a global (hir_gwrite.rs) followed it
var g: any = g || {};
var h: any = (h && h.x) || g;
const k = ["a", "b"].join("");
g[k] = 1;
Object.assign(g, { c: 2 });
h[k + "2"] = 3;
console.log(JSON.stringify(g), JSON.stringify(h), typeof (globalThis as any).ab);
