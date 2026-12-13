/// <reference path="./highlight-js.d.ts" />
// pi's packages/coding-agent/src/utils/syntax-highlight.ts, html.ts and highlight-js.d.ts copied verbatim
// (pi e9134c2f9). The ambient `declare module "highlight.js/lib/core.js"` types hljs as pi's own
// method-bearing interface HighlightJsApi, while the implementation is lib/npm's annotated
// highlight.js (whose value is typed HLJSApi): every call goes through the interface.
import { getHighlightLanguageCount, highlight, renderHighlightedHtml, supportsLanguage } from "./syntax-highlight.ts";

const theme = {
  keyword: (s: string) => "[k:" + s + "]",
  string: (s: string) => "[s:" + s + "]",
  title: (s: string) => "[t:" + s + "]",
  comment: (s: string) => "[c:" + s + "]",
  number: (s: string) => "[n:" + s + "]",
  built_in: (s: string) => "[b:" + s + "]",
  default: (s: string) => "{" + s + "}",
};

const samples: Array<[string, string]> = [
  ["typescript", 'const x: number = 1; // one\nfunction f(a: string) { return "q" + a; }'],
  ["python", 'def f(x):\n    """doc"""\n    return x + 1  # inc'],
  ["rust", 'fn main() {\n    let s = "hi";\n    println!("{}", s);\n}'],
  ["json", '{"a": [1, 2.5, true, null], "b": "<&>"}'],
  ["bash", 'for i in 1 2 3; do echo "$i"; done'],
  ["go", 'package main\nimport "fmt"\nfunc main() { fmt.Println(42) }'],
];
for (const [language, code] of samples) {
  console.log(language + ":");
  console.log(highlight(code, { language, theme }));
  console.log(highlight(code, { language, ignoreIllegals: true }));
}
console.log(highlight("x <y> & z", { language: "javascript", theme }));
console.log(renderHighlightedHtml('<span class="hljs-keyword">if</span> a &lt; b &#x41;&#66;', theme));
console.log(supportsLanguage("python"), supportsLanguage("cobol"), supportsLanguage("ts"));
console.log(getHighlightLanguageCount());
