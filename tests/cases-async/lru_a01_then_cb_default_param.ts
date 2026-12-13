// The then callback's second parameter has a default value: the runtime passes only one value, the rest are undefined (so the default is used)
const cb = (v: number | undefined, updateCache = false): number | undefined => {
  console.log('cb', v, updateCache)
  return v
}
const eb = (er: unknown): number | undefined => { console.log('eb', String(er)); return undefined }
const p = new Promise<number | undefined>(res => res(5)).then(cb, eb)
p.then(v => console.log('done', v))
new Promise<number | undefined>((_, rej) => rej(new Error('x'))).then(cb, eb).then(v => console.log('done2', v))
