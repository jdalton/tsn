// Timing workload (release bar, pi/daemon load; tools/remote-pirun.sh --time): tests/cases-npm/md_01_commonmark's inputs parsed
// with fromMarkdown (mdast-util-from-markdown 2.0.3 + micromark 4.0.2, CommonMark only) ROUNDS times (argv[2], default 1), then one
// document of all inputs repeated DOCREP times (argv[3], default 2) parsed five times. Prints node counts only.
import { fromMarkdown } from "mdast-util-from-markdown";
import type { Nodes } from "mdast";

const inputs: string[] = [
  "",
  "Hello, *world*!",
  "# Heading 1\n## Heading 2 ##\n###### six\n####### seven",
  "Setext\n======\n\nSecond\n------",
  "Para one\nstill one.\n\nPara two.",
  "*em* _em_ **strong** __strong__ ***both*** *nested **strong** em*",
  "a * not em * b, foo*bar*baz, _not_em_inside",
  "- one\n- two\n  - nested\n  - nested 2\n- three",
  "1. first\n2. second\n\n   continued para\n3. third",
  "3) start at three\n4) four",
  "* tight\n* list\n\n* loose now",
  "> quote line\n> more\n>\n> > nested quote\n\nafter",
  "```js\nconst x = 1;\n```\n\n~~~\ntilde fence\n~~~",
  "    indented code\n    line 2\n\npara",
  "Use `code` and `` co`de `` here.",
  "[link](http://example.com \"title\") and [ref][r] and [r]\n\n[r]: /url 'Ref Title'",
  "![alt *text*](img.png) ![ref img][r]\n\n[r]: <a b.png>",
  "<http://auto.link> <mail@example.com>",
  "<div>\n*html block*\n</div>\n\ninline <span class=\"x\">html</span> ok",
  "---\n***\n_ _ _",
  "line one  \nline two\\\nline three",
  "&amp; &copy; &#35; &#x1F600; &nosuch; &AElig;",
  "\\*not em\\* \\# \\[x\\]",
  "\tTab start\n-\tlist with tab",
  "a\r\nb\rc\n",
  "<!-- comment -->\n\n<?php echo 1; ?>\n\n<![CDATA[x]]>",
  "[foo]: /bar\n[Foo]: /baz\n\n[FOO] [foo][] [x][foo]",
  "# heading with `code` and *em*\n\n> - list in quote\n>   1. ordered\n",
  "中文段落，**加粗**和*斜体*。\n\n日本語のテキスト。",
  "😀 emoji *🎉* text",
];

function count(n: Nodes): number {
  let k = 1;
  if ("children" in n) for (const c of n.children) k += count(c);
  return k;
}
const ROUNDS = Number(process.argv[2] || "1");
const DOCREP = Number(process.argv[3] || "2");
let nodes = 0;
for (let r = 0; r < ROUNDS; r++) for (const src of inputs) nodes += count(fromMarkdown(src));
const doc = Array.from({ length: DOCREP }, () => inputs.join("\n\n")).join("\n\n");
let dnodes = 0;
for (let r = 0; r < 5; r++) dnodes += count(fromMarkdown(doc));
console.log("messages", ROUNDS * inputs.length, "parses,", nodes, "nodes");
console.log("document", doc.length, "chars x5,", dnodes, "nodes");
