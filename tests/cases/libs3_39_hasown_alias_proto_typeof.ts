// const hasOwn = Object.prototype.hasOwnProperty then hasOwn.call(o, k) (fuse.js's KeyStore); typeof String.prototype.normalize (fuse.js's diacritics)
const hasOwn = Object.prototype.hasOwnProperty
const keyMap: Record<string, number> = { a: 1 }
function has(k: string) { return hasOwn.call(keyMap, k) }
const norm: (s: string) => string = typeof String.prototype.normalize === 'function' ? (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '') : (s) => s
console.log(has("a"), has("b"), hasOwn.call({ x: 1 }, "x"), norm("café"), typeof String.prototype.trim === 'function')
