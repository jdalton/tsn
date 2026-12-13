// moo: tokenize generated source text with a stateful lexer (keywords, numbers, strings with escapes, comments, template
// literals with nested interpolation states, error tokens), using reset / save / next and line / column tracking.
import moo from "moo";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const lexer = moo.states({
  main: { ws: /[ \t]+/, nl: { match: /\r?\n/, lineBreaks: true }, comment: /\/\/.*?$/, block: { match: /\/\*[^]*?\*\//, lineBreaks: true }, number: /0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/,
    string: { match: /"(?:\\["\\nrt]|[^\n"\\])*"/, value: (s: string) => s.slice(1, -1) }, tplStart: { match: "`", push: "tpl" }, lbrace: { match: "{", push: "main" }, rbrace: { match: "}", pop: 1 },
    ident: { match: /[a-zA-Z_$][\w$]*/, type: moo.keywords({ kw: ["let", "const", "if", "else", "for", "while", "return", "function", "class", "new", "import", "export"], lit: ["true", "false", "null"] }) },
    op: ["===", "!==", "==", "!=", "<=", ">=", "=>", "&&", "||", "++", "--", "+=", "-=", "+", "-", "*", "/", "%", "=", "<", ">", "!", "?", ":", ".", ",", ";", "(", ")", "[", "]"], bad: moo.error },
  tpl: { tplEnd: { match: "`", pop: 1 }, interp: { match: "${", push: "main" }, tplText: { match: /(?:[^`$\\]|\\[^]|\$(?!\{))+/, lineBreaks: true } },
});
function src(n: number): string {
  let s = "// file " + n + "\nimport { " + word() + " } from \"./" + word() + ".js\";\n";
  for (let f = 0; f < 30; f++) {
    s += "export function " + word() + f + "(" + word() + ", " + word() + ") {\n  /* block\n     comment " + word() + " */\n";
    for (let k = 0; k < 8; k++) {
      switch (rnd(7)) {
        case 0: s += "  const " + word() + k + " = " + rnd(1000) + " * 0x" + rnd(255).toString(16) + " + " + (rnd(1000) / 10) + "e-" + rnd(5) + ";\n"; break;
        case 1: s += "  let " + word() + " = \"str \\\"" + word() + "\\\" \\n\" + `tpl ${" + word() + " + `inner ${" + rnd(9) + "}`} tail $ \\` x`;\n"; break;
        case 2: s += "  if (" + word() + " !== null && " + word() + " <= " + rnd(99) + ") { return " + word() + " ? true : false; } else { " + word() + "++; }\n"; break;
        case 3: s += "  for (let i = 0; i < " + rnd(100) + "; i += 1) { " + word() + "[i] = (x) => x % " + (1 + rnd(9)) + "; }\n"; break;
        case 4: s += "  return new " + word() + "(" + word() + "." + word() + ", [1, 2, " + rnd(9) + "]); // trailing " + word() + "\n"; break;
        case 5: s += "  " + word() + " = " + word() + " || " + word() + " && !" + word() + (rnd(6) == 0 ? " # @ oops" : "") + ";\n"; break;
        default: s += "\n";
      }
    }
    s += "}\n";
  }
  return s;
}
let h = 67, tokens = 0, lines = 0, bad = 0;
const kinds = new Map<string, number>();
for (let i = 0; i < 240; i++) {
  const text = src(i);
  let cur = text;
  lexer.reset(cur);
  let t: any, saved: any = null, at = 0, depth = 0, savedText = "";
  while ((t = lexer.next())) {
    tokens++; kinds.set(t.type, (kinds.get(t.type) ?? 0) + 1);
    if (t.type == "bad") { bad++; const st = lexer.save(); cur = cur.slice(t.offset + 1); lexer.reset(cur, { ...st, line: t.line, col: t.col + 1 } as any); continue; }
    if (t.type == "nl") lines++; if (t.type == "lbrace") depth++; if (t.type == "string" || t.type == "number") h = hash(h, t.value);
    if (tokens % 5000 == 0) { saved = lexer.save(); at = t.offset + t.text.length; savedText = cur; h = hash(h, t.type + ":" + t.line + ":" + t.col + ":" + depth + ":" + lexer.formatError(t, "here").split("\n")[0]); }
  }
  if (saved) { lexer.reset(savedText.slice(at), saved); let n = 0; for (const _x of lexer) n++; tokens += n; }
}
console.log("tokens", tokens, "lines", lines, "bad", bad, "hash", h);
for (const k of [...kinds.keys()].sort()) console.log(k, kinds.get(k));
