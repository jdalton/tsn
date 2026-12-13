// Test the y (sticky) flag: use lastIndex to take words one by one, implementing a small arithmetic tokenizer and evaluating it.
interface Token {
  kind: string;
  text: string;
}

function tokenize(src: string): Token[] {
  const ws = /\s+/y;
  const num = /\d+(?:\.\d+)?/y;
  const ident = /[A-Za-z_]\w*/y;
  const op = /[-+*\/()]/y;
  const out: Token[] = [];
  let pos = 0;
  while (pos < src.length) {
    ws.lastIndex = pos;
    if (ws.test(src)) {
      pos = ws.lastIndex;
      continue;
    }
    num.lastIndex = pos;
    let m = num.exec(src);
    if (m) {
      out.push({ kind: "num", text: m[0] });
      pos = num.lastIndex;
      continue;
    }
    ident.lastIndex = pos;
    m = ident.exec(src);
    if (m) {
      out.push({ kind: "id", text: m[0] });
      pos = ident.lastIndex;
      continue;
    }
    op.lastIndex = pos;
    m = op.exec(src);
    if (m) {
      out.push({ kind: "op", text: m[0] });
      pos = op.lastIndex;
      continue;
    }
    out.push({ kind: "bad", text: src.charAt(pos) });
    pos++;
  }
  return out;
}

const toks = tokenize("rate * (12.5 + 7) - x1 / 2 # done");
console.log(toks.length);
console.log(toks.map((t) => t.kind + ":" + t.text).join(" "));
console.log(toks.filter((t) => t.kind === "num").map((t) => Number(t.text)).reduce((a, b) => a + b, 0));

// When a sticky match fails, lastIndex resets to zero.
const y = /ab/y;
console.log(y.test("abab"), y.lastIndex, y.test("abab"), y.lastIndex, y.test("abab"), y.lastIndex);
y.lastIndex = 1;
console.log(y.test("abab"), y.lastIndex, y.sticky, y.flags);
