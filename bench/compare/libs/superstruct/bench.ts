// superstruct benchmark: validate, coerce and mask a batch of records against a nested schema with the unmodified sources.
// stdout: deterministic counts only.
import { object, string, number, boolean, array, optional, union, literal, enums, size, min, pattern, defaulted, validate, is, mask, create } from './src/index.ts'

const User = object({
  id: min(number(), 0),
  name: size(string(), 1, 40),
  email: pattern(string(), /^[a-z0-9.]+@[a-z0-9]+\.[a-z]+$/),
  role: enums(['admin', 'user', 'guest']),
  active: boolean(),
  tags: array(string()),
  address: optional(object({ city: string(), zip: pattern(string(), /^\d{5}$/) })),
  kind: union([literal('a'), literal('b')]),
})
const WithDefaults = object({ id: number(), score: defaulted(number(), 0), label: defaulted(string(), 'none') })

const roles = ['admin', 'user', 'guest', 'root']
let ok = 0, bad = 0, masked = 0, created = 0, isCount = 0
for (let r = 0; r < 60; r++) {
  for (let i = 0; i < 1000; i++) {
    const rec = {
      id: i % 97 === 0 ? -1 : i,
      name: 'user' + i,
      email: i % 89 === 0 ? 'broken' : 'u' + i + '@example.com',
      role: roles[i % 4],
      active: i % 2 === 0,
      tags: ['t' + (i % 5), 't' + (i % 7)],
      address: i % 3 === 0 ? { city: 'C' + i, zip: String(10000 + (i % 90000)) } : undefined,
      kind: i % 2 === 0 ? 'a' : 'b',
    }
    const [err] = validate(rec, User)
    if (err === undefined) ok++
    else bad++
    if (is(rec.address, optional(object({ city: string(), zip: string() })))) isCount++
    try {
      const m = mask(rec, User)
      masked += Object.keys(m).length
    } catch {
      masked += 0
    }
    const c = create({ id: i }, WithDefaults)
    created += c.score + c.label.length
  }
}
console.log('ok', ok, 'bad', bad, 'is', isCount, 'masked', masked, 'created', created)
