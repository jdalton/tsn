// predicted regex sites in functions the static estimate says no loop runs (called through a table, as colord's parsers):
// the direct calls out of line (rt/tsn2_cold.h tsn2p_rxd_*_x). Every receiver and subject the general call handles.
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
const RGB = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;
const HEX = /^#([0-9a-f]{3,8})$/i, G = /(\d)(?<x>[a-z])?/g, Y = /\d/y, WORD = /\w+/;
class Sub extends RegExp {}
function pRgb(s: any): unknown {
  const m = RGB.exec(s);
  const n = m || HEX.exec(s);
  return n ? [n.index, n[1], n[2], n[4], n.length, n.input === s] : null;
}
function pHex(s: any): unknown { return HEX.test(s) ? s.length : -1; }
function pMatch(s: any): unknown { return [j(s.match(WORD)), j(String(s).match(G)), j(String(s).match(RGB)?.slice(1))]; }
function pRep(s: any): unknown { return [String(s).replace(G, "<$1|$<x>>"), String(s).replace(WORD, (w) => w.toUpperCase()), String(s).replaceAll(G, "$&$&"), String(s).replace(HEX, "$1")]; }
function pState(s: any): unknown {
  G.lastIndex = 1; const a = G.test(s); const li = G.lastIndex;
  Y.lastIndex = 2; const b = Y.exec(s); const ly = Y.lastIndex;
  return [a, li, j(b), ly];
}
let swapped: RegExp = /x/;
function pSwap(s: any): unknown { return [swapped.test(s), j(swapped.exec(s))]; }
const table: Array<(s: any) => unknown> = [pRgb, pHex, pMatch, pRep, pState, pSwap];
const subjects: any[] = ["rgb(1, 2, 3)", "RGBA(10,20,30,0.5)", "#abc", "#ABCDEF12", "a1b2c3 d4", "", "日本 rgb(1,2,3)", "x9y8", 12345, null, undefined, { toString: () => "#fff" }, "rgb(1,2,3)".repeat(3).slice(10, 22)];
for (let r = 0; r < 4; r++) {
  if (r === 1) { (RGB as any).lastIndex = { valueOf: () => 0 }; swapped = /\d+/g; }
  if (r === 2) { Object.defineProperty(HEX, "exec", { value: (s: string) => (s === "#abc" ? ["#abc", "own"] : null), configurable: true }); swapped = new Sub("y\\d"); }
  if (r === 3) { delete (HEX as any).exec; Object.freeze(WORD); swapped = new RegExp("(?<n>[a-z])\\d", "d"); }
  for (const s of subjects) for (let i = 0; i < table.length; i++) {
    let v: unknown;
    try { v = table[i](s); } catch (e) { v = "throws " + (e as Error).constructor.name; }
    out.push(r + " " + i + " " + j(s) + " " + j(v));
  }
}
console.log(out.join("\n"));
