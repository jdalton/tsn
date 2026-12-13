// mdast-util-from-markdown 2.0.3 + micromark 4.0.2 (route ③, annotated original JS): CommonMark only.
// Each input is parsed with fromMarkdown(source) and the whole tree (every field, with positions) is printed by dump.ts.
import { fromMarkdown } from "mdast-util-from-markdown";
import { dump } from "./dump.ts";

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

for (const src of inputs) {
  const out: string[] = [];
  dump(fromMarkdown(src), 0, out);
  console.log(JSON.stringify(src));
  console.log(out.join("\n"));
}
