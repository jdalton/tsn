// Library perf gate (bench/libs): superstruct validates 60k valid and 60k invalid objects (object/array/union/refine/optional/coerce).
// tags are unknown[]: a fixed-element-type array (string[]) seen through unknown as any[] (array() validating it) is not supported yet
// (tsn stops explicitly; docs/REPORT-perf6.md).
import { object, string, number, array, optional, union, literal, enums, integer, size, refine, validate, is, create, defaulted, trimmed, min } from './src/index.ts';

const Email = refine(string(), 'email', (v) => v.includes('@'));
const User = object({
  name: size(trimmed(string()), 1, 50),
  age: min(integer(), 0),
  email: Email,
  tags: array(string()),
  role: enums(['admin', 'user']),
  id: union([string(), number()]),
  kind: literal('person'),
  note: defaulted(optional(string()), '-'),
});
let ok = 0, bad = 0, chars = 0;
for (let i = 0; i < 60000; i++) {
  const good = { name: ' u' + i + ' ', age: i % 90, email: 'u' + i + '@x.com', tags: ['a', 'b' + (i % 7)] as unknown[], role: i % 3 === 0 ? 'admin' : 'user', id: i % 2 === 0 ? i : 's' + i, kind: 'person' };
  const v = create(good, User);
  chars += v.name.length + (v.note ?? "").length;
  if (is(good, User)) ok++;
  const wrong = { name: '', age: -1.5, email: 'nope', tags: [1] as unknown[], role: 'root', id: true, kind: 'x' };
  const [err] = validate(wrong, User);
  if (err) bad += err.failures().length;
}
console.log('superstruct', ok, bad, chars);
