// CRC-32 through the built-in: node:zlib's crc32. tsn binds it to the system zlib (lib/node/zlib.ts,
// rt/tsn_node.h, -DTSN_USE_ZLIB -lz); Node uses its bundled Chromium zlib (SIMD crc32).
import { crc32 } from "node:zlib";

function bench(n: number): void {
  const d = fillBytes(n, 1);
  console.log("crc32_zlib", n, crc32(d));
  timeit(n, n, () => crc32(d) & 1023);
}
