function isPlainObject(x: unknown): x is { [key: string]: any } {
  if (Object.prototype.toString.call(x) !== '[object Object]') {
    return false
  }
  const prototype = Object.getPrototypeOf(x)
  return prototype === null || prototype === Object.prototype
}
class K { a = 1 }
class E2 extends Error {}
const vals: unknown[] = [{ a: 1 }, [1], 'x', 3, true, null, undefined, new K(), new Map([[1, 2]]), new Set([1]), new Date(0), /x/, () => 1, new E2('m'), new TypeError('t'), 10n]
for (const v of vals) console.log(Object.prototype.toString.call(v), isPlainObject(v))
