// res.json(): parses into a typed object; the same for gzipped ones and ones with a BOM.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Sample {
  message: string;
  list: number[];
  nested: { ok: boolean; text: string };
}

async function main(): Promise<void> {
  const res = await fetch(base + "/gzip");
  const data = (await res.json()) as Sample;
  console.log(data.message.length, data.message.slice(0, 11));
  console.log(data.list.length, data.list[7], data.list.reduce((a, b) => a + b, 0));
  console.log(data.nested.ok, data.nested.text);

  // A leading BOM is not part of the content.
  const r2 = await fetch(base + "/bom");
  const d2 = (await r2.json()) as { bom: boolean };
  console.log(d2.bom);
  const r3 = await fetch(base + "/bom");
  const t3 = await r3.text();
  console.log(t3.length, t3);

  // Not JSON: throws SyntaxError.
  const r4 = await fetch(base + "/status/200?body=notjson");
  try {
    await r4.json();
    console.log("no error?");
  } catch (e) {
    console.log(e instanceof SyntaxError, (e as Error).name, (e as Error).message);
  }
  // An empty body is also not JSON.
  const r5 = await fetch(base + "/status/200");
  try {
    await r5.json();
    console.log("no error?");
  } catch (e) {
    console.log(e instanceof SyntaxError, (e as Error).message);
  }
}

main();
