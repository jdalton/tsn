// A large response body: the content from the several read methods is the same.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function checksum(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return h;
}

async function main(): Promise<void> {
  const n = 3000000;
  const res = await fetch(base + "/big?n=" + n);
  console.log(res.status, res.headers.get("content-length"));
  const text = await res.text();
  console.log(text.length, checksum(text), text.slice(0, 20), JSON.stringify(text.slice(text.length - 5)));

  const r2 = await fetch(base + "/big?n=" + n);
  const bytes = new Uint8Array(await r2.arrayBuffer());
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 997) sum += bytes[i];
  console.log(bytes.length, sum);

  const r3 = await fetch(base + "/big?n=" + n);
  const buf = await r3.arrayBuffer();
  console.log(buf.byteLength, new Uint8Array(buf)[12345] === bytes[12345]);

  // Streaming read: adding up chunk by chunk.
  const r4 = await fetch(base + "/big?n=" + n);
  const reader = r4.body!.getReader();
  let total = 0;
  let chunks = 0;
  let h = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    chunks++;
    for (let i = 0; i < value.length; i += 4099) h = (h + value[i]) % 65521;
  }
  console.log(total, chunks > 1);

  // Read only the beginning and then stop.
  const r5 = await fetch(base + "/big?n=50000000");
  const rd = r5.body!.getReader();
  const firstChunk = await rd.read();
  console.log(firstChunk.done, firstChunk.value !== undefined && firstChunk.value.length > 0);
  await rd.cancel();
  console.log("cancelled");
}

main();
