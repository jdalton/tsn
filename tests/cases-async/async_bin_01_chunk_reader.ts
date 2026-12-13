// Reading bytes in chunks asynchronously: simulate streaming reads; multi-byte characters spanning chunks must wait until they are complete before decoding
function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
class ChunkSource {
  private pos = 0;
  private data: Uint8Array;
  private size: number;
  constructor(data: Uint8Array, size: number) {
    this.data = data;
    this.size = size;
  }
  async read(): Promise<Uint8Array | undefined> {
    await delay(1);
    if (this.pos >= this.data.length) return undefined;
    const chunk = this.data.subarray(this.pos, this.pos + this.size);
    this.pos += chunk.length;
    return chunk;
  }
}
// At the end of this chunk a few bytes are "the first half of a character"
function incompleteTail(chunk: Uint8Array): number {
  for (let back = 1; back <= 3 && back <= chunk.length; back++) {
    const b = chunk[chunk.length - back];
    if ((b & 0xc0) === 0x80) continue;
    const need = b >= 0xf0 ? 4 : b >= 0xe0 ? 3 : b >= 0xc0 ? 2 : 1;
    return need > back ? back : 0;
  }
  return 0;
}
async function readAllText(src: ChunkSource): Promise<string[]> {
  const dec = new TextDecoder();
  const pieces: string[] = [];
  let carry = new Uint8Array(0);
  while (true) {
    const chunk = await src.read();
    if (chunk === undefined) break;
    const joined = new Uint8Array(carry.length + chunk.length);
    joined.set(carry);
    joined.set(chunk, carry.length);
    const tail = incompleteTail(joined);
    pieces.push(dec.decode(joined.subarray(0, joined.length - tail)));
    carry = joined.slice(joined.length - tail);
  }
  if (carry.length > 0) pieces.push(dec.decode(carry));
  return pieces;
}
async function checksumChunks(src: ChunkSource): Promise<number> {
  let sum = 0;
  let count = 0;
  while (true) {
    const chunk = await src.read();
    if (chunk === undefined) break;
    for (const b of chunk) sum = (sum * 31 + b) >>> 0;
    count++;
  }
  return sum + count;
}
async function main(): Promise<void> {
  const text = "héllo wörld — 日本語 😀 end";
  const bytes = new TextEncoder().encode(text);
  for (const size of [1, 2, 3, 5, 7, 100]) {
    const pieces = await readAllText(new ChunkSource(bytes, size));
    console.log(size, pieces.length, pieces.join("") === text);
  }
  const sums = await Promise.all([checksumChunks(new ChunkSource(bytes, 4)), checksumChunks(new ChunkSource(bytes, 9)), checksumChunks(new ChunkSource(new Uint8Array(0), 4))]);
  console.log(sums.join(" "));
  const buffers = await Promise.all([1, 2, 3].map(async (n) => {
    await delay(4 - n);
    return new Uint8Array(n).fill(n);
  }));
  console.log(buffers.map((b) => b.join("")).join(","));
  // await inside a loop body: suspend halfway through the iteration and come back; the array and position are still there
  const steps = new Uint8Array([3, 1, 2]);
  let trace = "";
  for (const ms of steps) {
    await delay(ms);
    steps[2] = 9;
    trace += ms + ";";
  }
  for (let i = 0; i < steps.length; i++) {
    steps[i] += 1;
    await delay(1);
    trace += steps[i] + ",";
  }
  console.log(trace);
  const view = new DataView(new ArrayBuffer(4));
  view.setUint16(0, 0xabcd);
  await delay(1);
  view.setUint16(2, view.getUint16(0) + 1);
  console.log(view.getUint32(0).toString(16));
}
main().then(() => console.log("done"));
