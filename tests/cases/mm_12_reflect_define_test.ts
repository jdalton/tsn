// Reflect.defineProperty(re, 'test', { value }): attach an own test to a regex instance (minimatch's makeRe attaches the fast path)
const re = /^a+$/
console.log(re.test('aaa'), re.test('b'))
Reflect.defineProperty(re, 'test', { value: (f: string) => f.length === 2 })
console.log(re.test('aaa'), re.test('bb'))
const re2 = /^a+$/
console.log(re2.test('aaa'))
