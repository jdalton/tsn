// The result of a?.b is any (AbortSignal's reason): when there is no value it is undefined.
const f = (signal?: AbortSignal) => {
  const ac = new AbortController()
  const onSignalAbort = () => ac.abort(signal?.reason)
  let onAbort: (() => void) | undefined
  const stop = () => {
    signal?.removeEventListener('abort', onSignalAbort)
    if (onAbort) ac.signal.removeEventListener('abort', onAbort)
  }
  if (signal?.aborted) onSignalAbort()
  else signal?.addEventListener('abort', onSignalAbort)
  onAbort = () => console.log('aborted', ac.signal.aborted, String(ac.signal.reason))
  ac.signal.addEventListener('abort', onAbort)
  return { ac, stop }
}
const outer = new AbortController()
const { ac, stop } = f(outer.signal)
outer.abort('why')
console.log(ac.signal.aborted, ac.signal.reason)
stop()
const r = f()
r.ac.abort()
console.log(r.ac.signal.aborted)
