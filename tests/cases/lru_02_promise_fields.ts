type BF<V> = Promise<V | undefined> & {
  __returned: BF<V> | undefined
  __abortController: AbortController
  __staleWhileFetching: V | undefined
}
function make(v: number | undefined): BF<number> {
  const ac = new AbortController()
  const p = new Promise<number | undefined>(res => res(5))
  const bf: BF<number> = Object.assign(p, {
    __abortController: ac,
    __staleWhileFetching: v,
    __returned: undefined,
  })
  return bf
}
function isBF(p: unknown): p is BF<number> {
  const b = p as BF<number>
  return !!b && b instanceof Promise && Object.hasOwn(b, '__staleWhileFetching') && b.__abortController instanceof AbortController
}
const list: (number | BF<number> | undefined)[] = [1, make(7), undefined, make(undefined)]
for (const x of list) {
  if (isBF(x)) {
    console.log('bf', x.__staleWhileFetching, x.__returned === undefined)
    x.__returned = x
    console.log(x.__returned === x)
    const { __staleWhileFetching: s } = x
    console.log('s', s)
  } else console.log('v', x)
}
const b = make(3)
b.then(v => console.log('resolved', v))
