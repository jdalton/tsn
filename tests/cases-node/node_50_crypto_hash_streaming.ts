// Feeding the same input through several update calls should give the same result as feeding it once: by chunks, by characters, and with empty updates in between.
import { createHash, Hash } from "crypto";

const text = "the quick brown fox jumps over the lazy dog; 0123456789 ABCDEFGHIJ";
const algos: string[] = ["sha256", "sha1", "md5"];

function oneShot(algo: string, data: string): string {
  return createHash(algo).update(data).digest("hex");
}

// A hash object passed in as a parameter: fed chunk by chunk
function feedChunks(h: Hash, data: string, size: number): string {
  let i = 0;
  while (i < data.length) {
    h.update(data.slice(i, i + size));
    i += size;
  }
  return h.digest("hex");
}

function inChunks(algo: string, data: string, size: number): string {
  return feedChunks(createHash(algo), data, size);
}

function perChar(algo: string, data: string): string {
  const h = createHash(algo);
  for (let i = 0; i < data.length; i++) {
    h.update("");
    h.update(data.slice(i, i + 1));
  }
  return h.digest("hex");
}

for (const algo of algos) {
  const one = oneShot(algo, text);
  console.log(algo + " 一次 " + one);
  console.log("  7 字符一块 " + (inChunks(algo, text, 7) === one) + " 逐个字符 " + (perChar(algo, text) === one) + " 13 字符一块 " + (inChunks(algo, text, 13) === one));
  console.log("  换个顺序喂就不一样 " + (inChunks(algo, text.toUpperCase(), 7) !== one));
}
