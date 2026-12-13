// @noble/hashes's hexToBytes: first probe the built-in fromHex / toHex, decode manually if absent; (Uint8Array as any) is the class itself put into a dynamic value
const hasHexBuiltin: boolean = (() =>
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === 'function' && typeof Uint8Array.fromHex === 'function')();
function hexToBytes(hex: string): Uint8Array {
  if (hasHexBuiltin) return (Uint8Array as any).fromHex(hex);
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  return out;
}
console.log(hasHexBuiltin, hexToBytes('cafe01').join(','), typeof (Uint8Array as any));
let n = 0;
try { (Uint8Array as any).fromHex(String(n++)); } catch (e) { console.log(e instanceof TypeError, (e as Error).message, n); }
class Sig {
  r: number;
  constructor(r: number) { this.r = r; }
  static fromHex(h: string, scale?: number): Sig { return new Sig(parseInt(h, 16) * (scale ?? 1)); }
}
const ks: any[] = [Sig, Uint8Array as any];
for (const K of ks) {
  try { console.log(K.fromHex('ff').r, K.fromHex('10', 2).r); } catch (e) { console.log('TypeError', (e as Error).message); }
}
