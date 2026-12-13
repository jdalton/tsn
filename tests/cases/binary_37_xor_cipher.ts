// XOR encryption, stream-cipher-style pseudorandom bytes, hex output.
function hex(data: Uint8Array): string {
  let s = "";
  for (const b of data) s += b.toString(16).padStart(2, "0");
  return s;
}
function xorWith(data: Uint8Array, key: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length];
  return out;
}
const enc = new TextEncoder();
const dec = new TextDecoder();
const plain = enc.encode("attack at dawn — 黎明进攻");
const key = enc.encode("s3cr3t");
const cipher = xorWith(plain, key);
console.log(hex(cipher));
console.log(dec.decode(xorWith(cipher, key)));
// In-place XOR.
function xorInPlace(data: Uint8Array, k: number): void {
  for (let i = 0; i < data.length; i++) data[i] ^= k;
}
const block = new Uint8Array([0x00, 0xff, 0x0f, 0xf0, 0xaa]);
xorInPlace(block, 0x55);
console.log(hex(block));
xorInPlace(block.subarray(1, 3), 0xff);
console.log(hex(block));
// xorshift32 generating a keystream.
class KeyStream {
  private state = new Uint32Array(1);
  constructor(seed: number) {
    this.state[0] = seed;
  }
  next(): number {
    let x = this.state[0];
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state[0] = x;
    return this.state[0] & 0xff;
  }
  bytes(n: number): Uint8Array {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = this.next();
    return out;
  }
}
const ks = new KeyStream(2463534242);
const stream = ks.bytes(plain.length);
console.log(hex(stream.subarray(0, 12)));
const c2 = xorWith(plain, stream);
const again = new KeyStream(2463534242).bytes(plain.length);
console.log(hex(c2.subarray(0, 12)), dec.decode(xorWith(c2, again)) === dec.decode(plain));
// Rotation and byte swap.
function rotl8(b: number, n: number): number {
  return ((b << n) | (b >> (8 - n))) & 0xff;
}
const rot = new Uint8Array([0x81, 0x01, 0xf0]);
console.log(hex(rot.map((b) => rotl8(b, 1))), hex(rot.map((b) => rotl8(b, 4))));
function swap32(v: number): number {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v);
  b.reverse();
  return new DataView(b.buffer).getUint32(0);
}
console.log(swap32(0x11223344).toString(16), swap32(0xff000000).toString(16));
