// Object.assign({}, source...) whose result type is an intersection, with same-named fields intersected too (@noble/curves' hashToScalar): it lays out its own struct by source order
type D = { DST: string | Uint8Array; k: number; p: bigint; m: number };
function make(d: D) {
  const safeDefaults: D = { ...d };
  const dstOverride = (options?: { DST?: string }) => (options && options.DST !== undefined ? { DST: options.DST } : undefined);
  return (msg: string, options?: { DST?: string }): string => {
    const opts = Object.assign({}, safeDefaults, { DST: new Uint8Array(2) }, dstOverride(options), { p: 5n, m: 1 });
    const use = (o: { DST: string | Uint8Array; p: bigint; m: number; k: number }) => String(o.DST) + o.k + String(o.p) + o.m;
    return msg + ' ' + use(opts);
  };
}
const hashTo = make({ DST: 'a', k: 1, p: 2n, m: 3 });
console.log(hashTo('m'));
console.log(hashTo('m', { DST: 'q' }));
