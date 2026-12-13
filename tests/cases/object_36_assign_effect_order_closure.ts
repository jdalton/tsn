// Object.assign whose target and source contain side-effecting calls (@noble/curves' createHasher: Object.assign({}, safeDefaults, dstOverride(options)),
// inside a closure): each is evaluated once, left to right
type D = { DST: string | Uint8Array; k: number };
const log: string[] = [];
function make(d: D) {
  const safeDefaults: D = { ...d };
  const dstOverride = (options?: { DST?: string }) => (log.push('over'), options && options.DST !== undefined ? { DST: options.DST } : undefined);
  const base = () => (log.push('base'), { k: 7 });
  return (msg: string, options?: { DST?: string }): string => {
    const opts = Object.assign({}, safeDefaults, dstOverride(options));
    const o2 = Object.assign({ DST: 'x' as string | Uint8Array, k: 0 }, base(), dstOverride(options));
    return msg + String(opts.DST) + opts.k + String(o2.DST) + o2.k;
  };
}
const hashTo = make({ DST: 'a', k: 1 });
console.log(hashTo('m'), hashTo('m', { DST: 'q' }), log.join(','));
