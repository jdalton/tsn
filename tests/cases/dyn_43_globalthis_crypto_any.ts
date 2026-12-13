// @noble/hashes's randomBytes: typeof globalThis, (globalThis as any).crypto, calling getRandomValues on any
function randomBytes(bytesLength = 32): Uint8Array {
  const cr = typeof globalThis === 'object' ? (globalThis as any).crypto : null;
  if (typeof cr?.getRandomValues !== 'function') throw new Error('crypto.getRandomValues must be defined');
  return cr.getRandomValues(new Uint8Array(bytesLength));
}
const a = randomBytes(16);
const b = randomBytes();
console.log(a.length, b.length, a.some((x) => x !== 0) || b.some((x) => x !== 0));
console.log(typeof globalThis, typeof globalThis === 'object', typeof globalThis === 'function');
const pick = (x: boolean): any => (x ? (globalThis as any).crypto : undefined);
const c1 = pick(true);
const c2 = pick(false);
console.log(typeof c1.getRandomValues, typeof c1?.randomUUID, typeof c2?.getRandomValues);
const r = c1.getRandomValues(new Uint32Array(4)) as Uint32Array;
console.log(r.length, (c1.randomUUID() as string).length);
