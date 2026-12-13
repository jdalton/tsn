// zlib's zstd: one-shot and streams, parameters, errors
import * as zlib from "node:zlib";

const z: any = zlib;
const sh = (n: string, f: () => unknown): void => {
  try {
    console.log(n, f());
  } catch (e: any) {
    console.log(n, "THROWS", e.name, e.code, e.message, e.errno);
  }
};
const c = z.constants;
console.log(z.versions === undefined, z.ZstdCompress.name, c.ZSTD_e_end);
const text = "the quick brown fox jumps over the lazy dog. ".repeat(50);
const small = z.zstdCompressSync(text);
console.log(small.toString("hex"), z.zstdDecompressSync(small).toString() === text);
sh("empty", () => z.zstdCompressSync("").toString("hex"));
sh("empty back", () => z.zstdDecompressSync(z.zstdCompressSync("")).length);
let seed = 1;
const big = Buffer.alloc(300000);
for (let i = 0; i < big.length; i++) {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  big[i] = i % 7 < 4 ? 65 + (i % 13) : seed >> 16;
}
const packed = z.zstdCompressSync(big);
console.log(zlib.crc32(packed), packed.length, z.zstdDecompressSync(packed).equals(big));
for (const params of [{ [c.ZSTD_c_compressionLevel]: 19 }, { [c.ZSTD_c_compressionLevel]: 1, [c.ZSTD_c_checksumFlag]: true }, { [c.ZSTD_c_contentSizeFlag]: 0 }]) {
  const p = z.zstdCompressSync(big, { params });
  console.log(p.length, zlib.crc32(p), z.zstdDecompressSync(p).equals(big));
}
sh("pledged", () => z.zstdCompressSync(text, { pledgedSrcSize: text.length }).toString("hex"));
sh("pledged wrong", () => z.zstdCompressSync(text, { pledgedSrcSize: 3 }).length);
sh("bad param", () => z.zstdCompressSync("x", { params: { 12345: 1 } }));
sh("bad value", () => z.zstdCompressSync("x", { params: { 100: "a" } }));
sh("bad param 2", () => z.zstdCompressSync("x", { params: { 3: 1 } }));
sh("bad level", () => z.zstdCompressSync("x", { params: { [c.ZSTD_c_windowLog]: 99 } }));
sh("not zstd", () => z.zstdDecompressSync(Buffer.from("not zstd at all")));
sh("truncated", () => z.zstdDecompressSync(packed.subarray(0, 1000)));
sh("truncated 2", () => z.zstdDecompressSync(small.subarray(0, 12)));
sh("nothing", () => z.zstdDecompressSync(Buffer.alloc(0)));
sh("corrupt", () => {
  const p = Buffer.from(small);
  p.fill(255, 8, 30);
  return z.zstdDecompressSync(p);
});
sh("two frames", () => z.zstdDecompressSync(Buffer.concat([small, small])).length);
sh("garbage after", () => z.zstdDecompressSync(Buffer.concat([small, Buffer.from("garbage")])).length);
sh("too large", () => z.zstdDecompressSync(packed, { maxOutputLength: 1000 }));
sh("flush", () => z.zstdCompressSync("x", { flush: 7 }));
z.zstdDecompress(packed, { maxOutputLength: 1000 }, (e: any, r: any) => {
  console.log("async too large", e.name, e.code, e.message, r);
  z.zstdDecompress(Buffer.from("no"), (e2: any, r2: any) => {
    console.log("async bad", e2 && e2.code, r2 && r2.length);
    z.zstdCompress(text, (e3: any, r3: any) => {
      console.log("async", e3, r3.equals(small));
      z.zstdDecompress(r3, (e4: any, r4: any) => {
        console.log("async back", e4, r4.toString() === text);
        streams();
      });
    });
  });
});
const a = z.zstdCompressSync("hello"), b = z.zstdCompressSync("world");
const skip = Buffer.from("502a4d1803000000010203", "hex");
const cat = (n: string, parts: Buffer[], o?: object): void => sh(n, () => z.zstdDecompressSync(Buffer.concat(parts), o).toString());
cat("partial magic", [a, b.subarray(0, 2)]);
cat("partial frame", [a, b.subarray(0, 6)]);
cat("magic only", [a, b.subarray(0, 4)]);
cat("skippable", [a, skip, b]);
cat("skip first", [skip, b]);
cat("zeros", [a, Buffer.alloc(3), b]);
cat("cut, not finished", [a.subarray(0, 8)], { finishFlush: c.ZSTD_e_continue });
cat("small chunks", [z.zstdCompressSync("q".repeat(128)), a, b], { chunkSize: 64 });
function st(n: string, parts: Buffer[]): Promise<void> {
  return new Promise((done) => {
    const d = z.createZstdDecompress();
    let o = "";
    d.on("data", (x: Buffer) => (o += x));
    d.on("end", () => console.log(n, "end", o, d.bytesWritten));
    d.on("error", (e: any) => console.log(n, e.code, o));
    d.on("close", done);
    for (const p of parts) d.write(p);
    d.end();
  });
}
async function streams(): Promise<void> {
  await st("two", [a, b]);
  await st("bytes", [...Buffer.concat([a, b])].map((x) => Buffer.from([x])));
  await st("cut", [a, b.subarray(0, 5)]);
  await st("garbage", [a, Buffer.from("xxxx")]);
  await st("none", []);

  const s = z.createZstdCompress();
  const out: Buffer[] = [];
  s.on("data", (d: Buffer) => out.push(d));
  s.on("end", () => {
    const all = Buffer.concat(out);
    console.log("stream", all.length, zlib.crc32(all), s.bytesWritten);
    const d = z.createZstdDecompress();
    let n = 0;
    d.on("data", (x: Buffer) => (n += x.length));
    d.on("end", () => console.log("stream back", n));
    for (let i = 0; i < all.length; i += 5000) d.write(all.subarray(i, i + 5000));
    d.end();
  });
  s.write(big.subarray(0, 100000));
  s.flush(() => {
    console.log("flushed", Buffer.concat(out).length > 0);
    s.end(big.subarray(100000));
  });
}
