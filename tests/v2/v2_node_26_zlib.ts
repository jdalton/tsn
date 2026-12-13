export {};
import * as zlib from "node:zlib";
import { gzipSync, gunzipSync, crc32, deflateRawSync, inflateRawSync, createGzip, createGunzip, constants } from "zlib";
import { promisify } from "node:util";

const text = "hello zlib ".repeat(50) + "end";
const gz = gzipSync(text);
console.log(gz.length > 10, gz[0], gz[1]);
console.log(gunzipSync(gz).toString() === text);
console.log(zlib.inflateSync(zlib.deflateSync(Buffer.from(text), { level: 9 })).toString().length);
const raw = deflateRawSync(Buffer.from("abcabcabcabc"));
console.log(raw.toString("hex"), inflateRawSync(raw).toString());
console.log(zlib.unzipSync(gz).toString().slice(0, 11), zlib.unzipSync(zlib.deflateSync("x")).toString());
console.log(crc32("hello"), crc32(Buffer.from("world"), 123), crc32(""));
console.log(constants.Z_SYNC_FLUSH, constants.BROTLI_PARAM_QUALITY, (zlib as any).default.codes.Z_DATA_ERROR, (zlib as any).default.codes["-3"]);

// two gzip members
const two = Buffer.concat([gzipSync("one "), gzipSync("two")]);
console.log(gunzipSync(two).toString());

// errors
try { gunzipSync(Buffer.from("not gzip data")); } catch (e: any) { console.log(e.message, e.code, e.errno); }
try { gunzipSync(gz.subarray(0, 20)); } catch (e: any) { console.log(e.message, e.code, e.errno); }
try { zlib.inflateSync(Buffer.from(text), { maxOutputLength: 10 }); } catch (e: any) { console.log(e.message, e.code); }
try { gunzipSync(gz, { maxOutputLength: 10 }); } catch (e: any) { console.log(e.name, e.message, e.code); }
try { zlib.createDeflate({ level: 42 }); } catch (e: any) { console.log(e.name, e.code, e.message); }
try { zlib.createDeflate({ chunkSize: 10 }); } catch (e: any) { console.log(e.code, e.message); }
try { gzipSync(42 as any); } catch (e: any) { console.log(e.code, e.message); }

// info / dictionary
const dict = Buffer.from("hello zlib ");
const dd = zlib.deflateSync(text, { dictionary: dict });
console.log(zlib.inflateSync(dd, { dictionary: dict }).toString() === text);
try { zlib.inflateSync(dd); } catch (e: any) { console.log(e.message, e.code); }
const info = zlib.gzipSync("abc", { info: true }) as any;
console.log(Buffer.isBuffer(info.buffer), info.engine instanceof zlib.Gzip, info.engine.bytesWritten);

// brotli
const br = zlib.brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
console.log(zlib.brotliDecompressSync(br).toString() === text);
try { zlib.brotliDecompressSync(Buffer.from([1, 2, 3, 4])); } catch (e: any) { console.log(e.message, e.code, e.errno); }
try { zlib.createBrotliCompress({ params: { 99: 1 } }); } catch (e: any) { console.log(e.name, e.code, e.message); }

// async parts one after another (Node finishes independent async zlib jobs on its thread pool in no fixed order)
function streams(next: () => void): void {
  const g = createGzip();
  const gu = createGunzip();
  const parts: Buffer[] = [];
  gu.on("data", (c: Buffer) => parts.push(c));
  gu.on("end", () => {
    console.log("stream:", Buffer.concat(parts).toString().length);
    next();
  });
  g.pipe(gu);
  for (let i = 0; i < 100; i++) g.write("line " + i + "\n");
  g.end();
}
function convenience(next: () => void): void {
  zlib.deflate("async data", (err, buf) => {
    console.log("deflate cb", err, buf.length > 0);
    zlib.inflate(buf, (err2, out) => {
      console.log("inflate cb", err2, out.toString());
      zlib.gunzip(Buffer.from("garbage"), (err3) => {
        console.log("gunzip err", err3 && err3.message, (err3 as any).code);
        promisify(zlib.gzip)("promised").then((b: Buffer) => {
          console.log("promisify", gunzipSync(b).toString());
          next();
        });
      });
    });
  });
}
function flush(): void {
  const d = zlib.createDeflate();
  const chunks: Buffer[] = [];
  d.on("data", (c: Buffer) => chunks.push(c));
  d.write("partial");
  d.flush(() => {
    console.log("flushed", zlib.inflateSync(Buffer.concat(chunks), { finishFlush: constants.Z_SYNC_FLUSH }).toString());
    d.end();
  });
}
streams(() => convenience(flush));
console.log(typeof zlib.Deflate, typeof zlib.createZstdDecompress);
