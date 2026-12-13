import type { Table, Text, Space, Token } from "./tokens.ts";
export class Tokenizer {
  last: Table | null = null;
  space(src: string): Space | Text | undefined {
    return src === " " ? { type: "space", raw: src } : src ? { type: "text", raw: src, text: src } : undefined;
  }
  table(src: string): Table | undefined {
    const t: Text = { type: "text", raw: src, text: src };
    const r: Table = { type: "table", raw: src, header: [{ text: src, tokens: [t] }], rows: [] };
    this.last = r;
    return r;
  }
}
export function render(toks: Token[]): string {
  let out = "";
  for (const t of toks) {
    if (t.type === "table") out += "<table>" + t.header.map((c) => c.text + render(c.tokens)).join("") + "</table>";
    else if (t.type === "text") out += t.text;
    else out += " ";
  }
  return out;
}
