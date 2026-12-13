// lru-cache's pattern: probe process's constant aliases and use them only via PROCESS.name; the generic class itself is passed to an unknown parameter.
type ForC = ((...a: any[]) => any) | { new (...a: any[]): any }
const PROCESS = (typeof process === 'object' && !!process ? process : {}) as { [k: string]: unknown }
const warn = (msg: string, type: string, code: string, fn: ForC) => {
  if (typeof PROCESS.emitWarning === 'function') {
    PROCESS.emitWarning(msg, type, code, fn)
    console.log('warned', code)
  } else {
    console.error(`[${code}] ${type}: ${msg}`)
  }
}
console.log(typeof PROCESS.emitWarning, typeof PROCESS.argv)
class Box<T> {
  v: T
  constructor(v: T) { this.v = v }
  warnMe(): void { warn('boxed ' + String(this.v), 'BoxWarning', 'BOX_1', Box) }
}
new Box(1).warnMe()
new Box('a').warnMe()
const t = setTimeout(() => console.log('never'), 100000)
if (t.unref) t.unref()
const timers: (undefined | ReturnType<typeof setTimeout>)[] = [undefined, undefined]
timers[0] = setTimeout(() => console.log('unref fires first'), 10)
timers[0].unref()
timers[1] = setTimeout(() => console.log('kept'), 20)
const t3 = setTimeout(() => console.log('cleared'), 5)
t3.ref()
clearTimeout(t3)
console.log('sync done', timers[0] ? 'has' : 'none')
