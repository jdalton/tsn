// gzip / deflate / br compressed responses: the body is decompressed automatically, and the response headers are kept as-is.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Sample {
  message: string;
  list: number[];
  nested: { ok: boolean; text: string };
}

async function main(): Promise<void> {
  let first = "";
  for (const path of ["/gzip", "/deflate", "/deflate-raw", "/br", "/gzip-chunks"]) {
    const res = await fetch(base + path);
    const enc = res.headers.get("content-encoding");
    const hasLength = res.headers.get("content-length") !== null;
    const text = await res.text();
    if (first === "") first = text;
    const data = JSON.parse(text) as Sample;
    console.log(path, res.status, enc, hasLength, text.length, text === first, data.list.length, data.nested.text);
  }
  // Reading as bytes: also decompressed.
  const r2 = await fetch(base + "/gzip");
  const bytes = new Uint8Array(await r2.arrayBuffer());
  console.log(bytes.length, bytes[0], bytes[bytes.length - 1]);
  // Streaming read: the chunks add up to the decompressed length.
  const r3 = await fetch(base + "/gzip-chunks");
  const reader = r3.body!.getReader();
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
  }
  console.log(total === bytes.length);
}

main();
