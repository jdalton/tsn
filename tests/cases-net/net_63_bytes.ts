// Reading the body as bytes: bytes() / arrayBuffer(), and the Uint8Array from a streaming read.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function hex(bytes: Uint8Array, n: number): string {
  const parts: string[] = [];
  for (let i = 0; i < Math.min(n, bytes.length); i++) parts.push(bytes[i].toString(16).padStart(2, "0"));
  return parts.join(" ");
}

async function main(): Promise<void> {
  const r1 = await fetch(base + "/bom");
  const b1 = await r1.bytes();
  // When reading as bytes, the BOM is kept as-is; when reading as text, it is removed.
  console.log(b1.length, hex(b1, 6), b1 instanceof Uint8Array);
  console.log(new TextDecoder().decode(b1));

  const r2 = await fetch(base + "/utf8");
  const buf = await r2.arrayBuffer();
  const view = new Uint8Array(buf);
  console.log(buf.byteLength, view.length, hex(view, 4), buf instanceof ArrayBuffer);

  const r3 = await fetch(base + "/status/200?body=abc");
  const b3 = await r3.bytes();
  console.log(Array.from(b3).join(","), r3.bodyUsed);
  try {
    await r3.bytes();
  } catch (e) {
    console.log((e as Error).message);
  }

  // No body: the length is 0.
  const r4 = await fetch(base + "/status/204");
  console.log((await r4.bytes()).length);
  const r5 = await fetch(base + "/status/204");
  console.log((await r5.arrayBuffer()).byteLength);

  // Each chunk from a streaming read is an independent Uint8Array.
  const r6 = await fetch(base + "/slow?n=3&ms=30");
  const reader = r6.body!.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  console.log(total, JSON.stringify(new TextDecoder().decode(all)));
}

main();
