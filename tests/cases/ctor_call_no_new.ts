// Calling built-in constructors without new: RegExp('…'), TypeError(…) (yaml's timestamp.ts, lexer.ts), see codegen/ctorcall.rs
const re = RegExp('^([0-9]{4})-([0-9]{1,2})' + '(?:T([0-9]{2}))?$')
console.log(re.test('2020-1'), re.test('2020-01T05'), re.test('x'), re.source)
function chk(s: unknown): string {
  if (typeof s !== 'string') throw TypeError('source is not a string')
  return s
}
try { chk(5) } catch (e) { console.log(e instanceof TypeError, e instanceof Error, (e as Error).message, (e as Error).name) }
const e2 = Error('plain')
console.log(e2.message, e2 instanceof Error)
const r2 = RangeError('r')
console.log(r2.name, r2.message)
