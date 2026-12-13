// marked benchmark: render a mixed Markdown document (headings, lists, tables, code, links, inline markup, HTML, CJK)
// to HTML many times with the unmodified marked sources. stdout: deterministic totals only.
import { marked } from "./src/marked.ts";

const parts: string[] = [
  "# Heading 1\n\n## Heading *2*\n\nSetext\n===\n\nSub\n---\n",
  "paragraph one\nline two with **bold**, *em*, ~~del~~, `code` and ***both***\n\nparagraph two\n",
  "- a\n- b\n  - b1\n  - b2\n- c\n\n1. one\n2. two\n   1. two-a\n   2. two-b\n3. three\n",
  "- [ ] todo\n- [x] done\n\n> quote\n> > nested\n>\n> - list in quote\n",
  "```js\nconst x = 1 < 2 && 3 > 2;\n```\n\n    indented code\n    line two\n",
  "| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n| 4 | 5 | 6 |\n",
  "[inline](https://example.com \"t\") ![img](/i.png \"it\") [ref][r] <https://auto.example>\n\n[r]: https://ref.example \"rt\"\n",
  "<div class=\"x\">\n<b>html block</b>\n</div>\n\ntext <span>inline</span> &amp; &lt; &#65; &copy;\n",
  "日本語のテキスト 🎉 emoji CJK 中文 한국어 hard  \nbreak and soft\nbreak\n",
];
let doc = "";
for (let i = 0; i < 40; i++) doc += parts[i % parts.length] + "\n";

let total = 0;
let h = 0;
for (let r = 0; r < 2500; r++) {
  const html = marked.parse(doc, { async: false }) as string;
  total += html.length;
  for (let i = 0; i < html.length; i += 7) h = (h * 31 + html.charCodeAt(i)) % 1000000007;
}
console.log("bytes", total, "hash", h);
