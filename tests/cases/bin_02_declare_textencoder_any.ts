// @noble/hashes writes its own `declare const TextEncoder: any;` (not depending on DOM types): it refers to the runtime's TextEncoder.
declare const TextEncoder: any;
function clean(...arrays: Uint8Array[]): void {
  for (let i = 0; i < arrays.length; i++) arrays[i].fill(0);
}
export function utf8ToBytes(str: string): Uint8Array {
  if (typeof str !== 'string') throw new TypeError('string expected');
  const encoded = new TextEncoder().encode(str);
  try {
    return new Uint8Array(encoded);
  } finally {
    clean(encoded);
  }
}
console.log(utf8ToBytes('héllo').join(','));
