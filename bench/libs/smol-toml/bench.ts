// Library perf gate (bench/libs): smol-toml parses and re-stringifies a generated ~150 KB TOML document 12 times.
import { parse, stringify } from './src-upstream/src/index.ts';

const parts: string[] = ['title = "bench"', 'version = 3', ''];
for (let i = 0; i < 600; i++) {
  parts.push('[server' + i + ']');
  parts.push('host = "10.0.' + (i % 256) + '.' + ((i * 7) % 256) + '"');
  parts.push('port = ' + (8000 + i));
  parts.push('enabled = ' + (i % 2 === 0));
  parts.push('ratio = ' + (i / 7).toFixed(4));
  parts.push('tags = ["a' + i + '", "b", "c\\u00e9"]');
  parts.push('started = 2024-01-' + String(1 + (i % 28)).padStart(2, '0') + 'T10:20:30Z');
  parts.push("path = 'C:\\data\\" + i + "'");
  parts.push('inline = { x = ' + i + ', y = -' + i + ', name = "n' + i + '" }');
  parts.push('[[server' + i + '.items]]');
  parts.push('k = 0x' + (i * 31).toString(16));
  parts.push('');
}
const doc = parts.join('\n');
let n = 0, h = 0;
for (let r = 0; r < 12; r++) {
  const v = parse(doc) as Record<string, unknown>;
  const s = stringify(v);
  n += Object.keys(v).length + s.length;
  for (let i = 0; i < s.length; i += 61) h = (h * 31 + s.charCodeAt(i)) >>> 0;
}
console.log('toml', doc.length, n, h);
