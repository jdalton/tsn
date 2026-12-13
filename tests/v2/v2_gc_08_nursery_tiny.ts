// tsn-env: TSN2_GC_NURSERY=256 TSN2_GC_TURN=1
// substring nodes that survive collections are copied out of their strings (tsn2_sl_detach); with a fixed nursery
// (TSN2_GC_NURSERY) of any size the copies and the collections they start must keep the nodes and their strings alive
const kept: string[] = [];
const maps: Map<string, string>[] = [];
let sum = 0;
async function turn(i: number): Promise<void> {
  // one "line" of a stream: a long text, parts of it kept (short ones: copied out after a collection), the rest dropped
  let text = "";
  for (let k = 0; k < 40; k++) text += `{"type":"stream_event","index":${i},"k":${k},"delta":"${"abcdefghij".repeat(k % 7 + 1)}é"}\n`;
  if (i % 3 === 0) text += "中文" + text;
  const lines = text.split("\n");
  const m = new Map<string, string>();
  for (let j = 0; j < lines.length; j++) {
    const l = lines[j];
    const a = l.indexOf("delta");
    if (a < 0) continue;
    const part = l.substring(a, a + 30);
    m.set(part.substring(0, 12) + j, l.substring(a + 8));
    if (j % 5 === 0) kept.push(text.substring(text.length >> 2, (text.length >> 2) + 40 + (j % 9)));
  }
  maps.push(m);
  if (maps.length > 20) maps.shift();
  if (kept.length > 300) kept.splice(0, 100);
  await null;
  for (const [k, v] of m) sum += k.length + v.charCodeAt(v.length >> 1);
}
async function main() {
  for (let i = 0; i < 300; i++) {
    await turn(i);
    if (i % 50 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  let h = 0;
  for (const s of kept) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  for (const m of maps) for (const [k, v] of m) h = (h * 31 + k.length * 7 + v.length) | 0;
  console.log(kept.length, maps.length, sum, h);
}
main();
