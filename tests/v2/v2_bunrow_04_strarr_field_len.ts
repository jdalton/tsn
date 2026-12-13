// `.length` of an element of a class field declared `string[]`: strings inline; values that are not strings (type lies
// through `any`, holes, out-of-range reads) take the generic read — arrays, objects with a length getter, undefined throws
class Buf {
  buffers: string[] = [];
  readonly names: readonly string[];
  offset = 0;
  constructor(names: string[]) { this.names = names; }
  write(s: string) { this.buffers.push(s); }
  total(): number {
    let n = 0;
    for (let i = 0; i < this.buffers.length; i++) n += this.buffers[i].length;
    return n;
  }
  slice(start: number, end: number): string {
    while (start - this.offset >= this.buffers[0].length) { this.offset += this.buffers[0].length; this.buffers.shift(); }
    return this.buffers[0].slice(start - this.offset, end - this.offset);
  }
  nameLen(i: number) { return this.names[i].length; }
}
const b = new Buf(["alpha", "be", ""]);
for (let k = 0; k < 200; k++) b.write("chunk" + k);
let acc = 0;
for (let k = 0; k < 100; k++) acc += b.total() + b.nameLen(k % 3);
console.log(acc, b.slice(30, 37), b.slice(400, 405), b.buffers.length);
let getter = 0;
const lies: any[] = [[1, 2, 3], { length: 7 }, { get length() { getter++; return 42; } }, 12, true, "ok", "é中"];
const c = new Buf(lies);
for (const v of lies) (c.buffers as any[]).push(v);
const out: unknown[] = [];
for (let i = 0; i < lies.length; i++) out.push(c.nameLen(i));
console.log(JSON.stringify(out), getter, c.total());
try { console.log(c.nameLen(99)); } catch (e) { console.log("threw", (e as Error).constructor.name); }
const h: any = new Buf([]); h.names = [, "x"];
try { console.log(h.nameLen(0)); } catch (e) { console.log("hole threw", (e as Error).constructor.name); }
console.log(h.nameLen(1));
