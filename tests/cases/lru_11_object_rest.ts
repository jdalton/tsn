// ...rest in object destructuring: a new object is created, and fields are copied from the source object according to rest's type
interface Opts { context?: string; status?: { memo?: string }; forceRefresh?: boolean; ttl?: number; allowStale?: boolean }
const get = (o: { ttl?: number; allowStale?: boolean }) => `${o.ttl} ${o.allowStale}`
function memo(memoOptions: Opts = {}) {
  const { context, status = { memo: 'none' }, forceRefresh, ...options } = memoOptions
  if (status && forceRefresh) status.memo = 'forced'
  return [context, status.memo, get(options)].join('|')
}
console.log(memo())
console.log(memo({ context: 'c', ttl: 5, forceRefresh: true }))
console.log(memo({ allowStale: true, status: {} }))
