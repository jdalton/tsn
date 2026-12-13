// General TypedArray / DataView / bitwise / const-mod / tuple / monotone-counter fast-loop correctness & edge cases
const WINDOW = 32768;
const WINDOW_MASK = WINDOW - 1;
const NIL = -32769;

function hash3(data: Uint8Array, pos: number): number {
  const v = (data[pos] << 16) | (data[pos + 1] << 8) | data[pos + 2];
  return Math.imul(v, 0x1e35a7bd) >>> 17;
}

// 1. TypedArray + DataView + Math.clz32 + Math.imul + module-const folding + monotone counter
function testDeflateLike(): string {
  const n = 256;
  const data = new Uint8Array(n);
  for (let i = 0; i < n; i++) data[i] = ((i * 37) ^ (i >>> 1)) & 0xff;
  // Create a repeated pattern so matches exist
  for (let i = 0; i < 32; i++) data[128 + i] = data[32 + i];

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const head = new Int32Array(32768);
  head.fill(NIL);
  const prev = new Int32Array(WINDOW);
  prev.fill(NIL);
  const cache = new Uint32Array(n);

  let bestLen = 0;
  let bestDist = 0;
  for (let pos = 0; pos + 4 <= n; pos++) {
    const h = hash3(data, pos);
    const cur = head[h];
    head[h] = pos;
    prev[pos & WINDOW_MASK] = cur;

    let cand = cur;
    let depth = 16;
    const first = view.getUint32(pos, true);
    while (cand >= 0 && depth-- > 0) {
      if (view.getUint32(cand, true) === first) {
        let len = 4;
        const maxLen = Math.min(258, n - pos);
        while (len + 4 <= maxLen) {
          const diff = view.getUint32(pos + len, true) ^ view.getUint32(cand + len, true);
          if (diff !== 0) {
            len += (31 - Math.clz32(diff & -diff)) >>> 3;
            break;
          }
          len += 4;
        }
        while (len < maxLen && data[pos + len] === data[cand + len]) len++;
        if (len > bestLen) {
          bestLen = len;
          bestDist = pos - cand;
        }
      }
      cand = prev[cand & WINDOW_MASK];
    }
    cache[pos] = ((bestLen << 16) | bestDist) >>> 0;
  }

  // Test big-endian DataView reads & slice fast path
  const be0 = view.getUint32(0, false);
  const be16 = view.getUint16(10, false);
  const le16 = view.getInt16(10, true);
  const sl = data.slice(32, 64);
  let sum = 0;
  for (let i = 0; i < sl.length; i++) sum += sl[i];

  // Test out-of-bounds DataView throws RangeError
  let oobOk = false;
  try {
    view.getUint32(n - 2, true);
  } catch (e) {
    oobOk = e instanceof RangeError;
  }

  return `${bestLen}:${bestDist}:${cache[128]}:${be0}:${be16}:${le16}:${sum}:${oobOk}:${data.byteLength}:${view.byteLength}`;
}

// 2. Tagged-key SetElem/GetElem on TypedArray & byteLength on mixed objects
function testTaggedTaAndByteLen(): string {
  const u16 = new Uint16Array(8);
  const keys: unknown[] = [0, 1, "2", 3, 7, 8, -1];
  for (let i = 0; i < keys.length; i++) {
    (u16 as unknown as Record<string, unknown>)[keys[i] as string] = (i + 1) * 1000;
  }
  const vals: unknown[] = [];
  for (let i = 0; i < keys.length; i++) {
    vals.push((u16 as unknown as Record<string, unknown>)[keys[i] as string]);
  }
  // Mixed byteLength: TA, DV, ArrayBuffer, plain object, getter object
  const objs: { byteLength: number }[] = [
    u16,
    new DataView(u16.buffer, 2, 10),
    u16.buffer,
    { byteLength: 42 },
    { get byteLength() { return 99; } },
  ];
  const lens = objs.map((o) => o.byteLength);
  return `${vals.join(",")}|${lens.join(",")}`;
}

// 3. Small-tuple return & destructuring + array iterator + polymorphism (>4 classes)
class EvalBase {
  score(buf: Uint8Array): number { return buf.length; }
}
class EvalA extends EvalBase {
  private tab = new Uint32Array(256);
  score(buf: Uint8Array): number {
    this.tab.fill(0);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += ++this.tab[buf[i]];
    return s;
  }
}
class EvalB extends EvalBase {
  score(buf: Uint8Array): number {
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] < 128 ? buf[i] : 256 - buf[i];
    return s;
  }
}
class EvalC extends EvalBase {
  score(buf: Uint8Array): number {
    let s = 0;
    for (let i = 0; i < buf.length; i++) s ^= buf[i];
    return s;
  }
}
class EvalD extends EvalBase {
  score(buf: Uint8Array): number {
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += (buf[i] & 1);
    return s;
  }
}
class EvalE extends EvalBase {
  score(buf: Uint8Array): number {
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += (buf[i] >>> 4);
    return s;
  }
}

function makeEval(k: number): EvalBase {
  switch (k) {
    case 0: return new EvalA();
    case 1: return new EvalB();
    case 2: return new EvalC();
    case 3: return new EvalD();
    default: return new EvalE();
  }
}

function pair(a: number, b: Uint8Array): [number, Uint8Array] {
  return [a, b];
}

function testTupleAndPoly(): string {
  const buf = new Uint8Array([1, 2, 3, 250, 2, 1, 128, 64]);
  const [tag, arr] = pair(7, buf);
  const scores: number[] = [];
  for (const k of [0, 1, 2, 3, 4]) {
    scores.push(makeEval(k).score(arr));
  }
  return `${tag}:${scores.join(",")}`;
}

// 4. Soundness: custom property on TypedArray + out-of-range integer arithmetic
function testSoundness(): string {
  const a = new Uint8Array(4);
  a[0] = 10;
  (a as unknown as Record<string, unknown>).extra = "ok";
  // Large values exceeding 32-bit int must not corrupt via int64/i32 shadow
  let acc = 0;
  for (let i = 0; i < 10; i++) {
    acc += 1000000000;
  }
  // TypedArray.from
  const b = Uint8Array.from([5, 10, 255, 256, -1]);
  return `${a[0]}:${(a as unknown as Record<string, unknown>).extra}:${acc}:${Array.from(b).join(",")}`;
}

// 5. DataView method calls whose arguments run code between LoadMethod and CallMethod
class DvReader {
  private view: DataView;
  private pos = 0;
  constructor(bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  readU8(): number {
    const v = this.view.getUint8(this.pos);
    this.pos++;
    return v;
  }
  readU32(le: boolean): number {
    const v = this.view.getUint32(this.pos, le);
    this.pos += 4;
    return v;
  }
}

function testDataViewSplitLoad(): string {
  const bytes = new Uint8Array([0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0, 0x42]);
  const r = new DvReader(bytes);
  const a = r.readU8();
  const b = r.readU32(false);
  const c = r.readU32(true);
  let calls = 0;
  const dv = new DataView(bytes.buffer);
  const getOff = (): number => { calls++; return 1; };
  const d = dv.getUint16(getOff(), false);
  return `${a}:${b}:${c}:${d}:${calls}`;
}

// 6. TypedArray stores/loads with boxed-value, int64, and double keys/values (BitWriter.alignToByte shape)
class BitFlush {
  buf = new Uint8Array(16);
  len = 0;
  bitBuf = 0;
  bitCnt = 0;
  write(val: number, cnt: number): void {
    this.bitBuf = (this.bitBuf | (val << this.bitCnt)) >>> 0;
    this.bitCnt += cnt;
    while (this.bitCnt >= 8) {
      this.buf[this.len++] = this.bitBuf & 0xff;
      this.bitBuf >>>= 8;
      this.bitCnt -= 8;
    }
  }
  align(): void {
    if (this.bitCnt > 0) {
      this.buf[this.len++] = this.bitBuf;
      this.bitBuf = 0;
      this.bitCnt = 0;
    }
  }
}

function testTaSetVariants(): string {
  const bw = new BitFlush();
  bw.write(0x17, 5);
  bw.align();
  bw.write(0xab, 8);
  bw.write(0x5, 3);
  bw.align();
  const out = Array.from(bw.buf.subarray(0, bw.len));
  const u16 = new Uint16Array(4);
  const idxV: unknown = 2;
  const valV: unknown = 0x1234;
  u16[idxV as number] = valV as number;
  u16[1.0] = 0x5678;
  return `${out.join(",")}|${u16[idxV as number]}:${u16[1]}`;
}

console.log(testDeflateLike());
console.log(testTaggedTaAndByteLen());
console.log(testTupleAndPoly());
console.log(testSoundness());
console.log(testDataViewSplitLoad());
console.log(testTaSetVariants());
