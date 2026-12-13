// Test using multiple branches in one regex with an exec loop: tokenize a small JSON-like text and check whether brackets are balanced.
interface Tok {
  kind: string;
  text: string;
  at: number;
}

function lex(src: string): Tok[] {
  const re = /\s+|("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|(true|false|null)\b|([{}\[\]:,])|(.)/g;
  const toks: Tok[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    if (m[1] !== undefined) toks.push({ kind: "string", text: m[1], at: m.index });
    else if (m[2] !== undefined) toks.push({ kind: "number", text: m[2], at: m.index });
    else if (m[3] !== undefined) toks.push({ kind: "keyword", text: m[3], at: m.index });
    else if (m[4] !== undefined) toks.push({ kind: "punct", text: m[4], at: m.index });
    else if (m[5] !== undefined) toks.push({ kind: "error", text: m[5], at: m.index });
  }
  return toks;
}

function balanced(toks: Tok[]): boolean {
  const stack: string[] = [];
  for (const t of toks) {
    if (t.kind !== "punct") continue;
    if (t.text === "{" || t.text === "[") {
      stack.push(t.text);
    } else if (t.text === "}" || t.text === "]") {
      const open = stack.pop();
      if (open === undefined || (open === "{") !== (t.text === "}")) {
        return false;
      }
    }
  }
  return stack.length === 0;
}

const docs: string[] = [
  `{"name": "regex \\"lib\\"", "version": 1.5e3, "tags": ["a", "b"], "ok": true, "none": null}`,
  `[1, -2.5, {"x": [ ]}, false]`,
  `{"broken": [1, 2}`,
  `{"bad": @value, 'single': 1}`,
];
for (const d of docs) {
  const toks = lex(d);
  const kinds = new Map<string, number>();
  for (const t of toks) {
    kinds.set(t.kind, (kinds.get(t.kind) ?? 0) + 1);
  }
  const summary = ["string", "number", "keyword", "punct", "error"].map((k) => `${k}=${kinds.get(k) ?? 0}`).join(" ");
  console.log(toks.length, summary, balanced(toks) ? "balanced" : "UNBALANCED");
  const errs = toks.filter((t) => t.kind === "error");
  if (errs.length > 0) {
    console.log("  errors at", errs.map((t) => `${t.at}:${t.text}`).join(" "));
  }
}
const strings = lex(docs[0]).filter((t) => t.kind === "string").map((t) => t.text.slice(1, -1).replace(/\\(.)/g, "$1"));
console.log(strings.join("|"));
const nums = lex(docs[1]).filter((t) => t.kind === "number").map((t) => Number(t.text));
console.log(nums.reduce((a, b) => a + b, 0), nums.length);
