// Library perf gate (bench/libs): marked parses a generated ~200 KB markdown document 10 times (headings, lists, emphasis,
// links, code, tables, blockquotes, html, entities).
import { marked } from './src/marked.ts';

let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ws = ['lorem', 'ipsum', 'dolor', 'sit', 'amet', 'tsn', 'compile', 'native', 'speed', 'markdown', 'parser', 'token'];
const w = () => ws[Math.floor(rnd() * ws.length)];
const words = (n: number) => { const p: string[] = []; for (let i = 0; i < n; i++) p.push(w()); return p.join(' '); };
const parts: string[] = [];
for (let s = 0; s < 120; s++) {
  parts.push('# ' + words(3) + ' ' + s + '\n');
  parts.push(words(20) + ' **' + words(2) + '** and _' + words(2) + '_ with `code ' + s + '` and [a link](https://example.com/' + s + ' "t") & <b>' + w() + '</b>.\n' + words(25) + '\n');
  parts.push('- ' + words(4) + '\n- ' + words(5) + '\n  - nested ' + words(3) + '\n- [ ] task ' + w() + '\n');
  parts.push('1. first ' + words(3) + '\n2. second ' + words(3) + '\n');
  parts.push('> quote ' + words(10) + '\n> more ' + words(6) + '\n');
  parts.push('```ts\nconst x' + s + ' = ' + s + ';\nfunction f() { return "' + w() + '"; }\n```\n');
  parts.push('| a | b | c |\n|---|:-:|--:|\n| ' + w() + ' | ' + s + ' | ' + w() + ' |\n| ' + w() + ' | ~~' + w() + '~~ | ' + s * 3 + ' |\n');
  parts.push('Autolink https://tsn.example/' + w() + ' and email x' + s + '@example.com; ' + words(12) + '  \nline break &copy; &#169;\n');
}
const doc = parts.join('\n');
let len = 0, h = 0;
for (let r = 0; r < 10; r++) {
  const html = marked.parse(doc, { async: false }) as string;
  len += html.length;
  for (let i = 0; i < html.length; i += 97) h = (h * 31 + html.charCodeAt(i)) >>> 0;
}
console.log('marked', doc.length, len, h);
