// A multi-byte character split exactly between two chunks: both text() and streaming decoding must reassemble it correctly.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const r1 = await fetch(base + "/utf8");
  const whole = await r1.text();
  console.log(JSON.stringify(whole), whole.length);

  const r2 = await fetch(base + "/utf8");
  const reader = r2.body!.getReader();
  const decoder = new TextDecoder();
  let out = "";
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    out += decoder.decode(value, { stream: true });
  }
  out += decoder.decode();
  console.log(out === whole, bytes);

  // Without the stream option, decoding each chunk separately: split characters become replacement characters (same as Node).
  const r3 = await fetch(base + "/utf8");
  const rd3 = r3.body!.getReader();
  const plain = new TextDecoder();
  let broken = "";
  for (;;) {
    const { done, value } = await rd3.read();
    if (done) break;
    broken += plain.decode(value);
  }
  console.log(broken.includes("�"), broken === whole);

  const r4 = await fetch(base + "/utf8");
  const all = new Uint8Array(await r4.arrayBuffer());
  console.log(all.length, new TextDecoder().decode(all) === whole);
}

main();
