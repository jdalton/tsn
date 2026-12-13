// Testing Map, Set, and objects containing them output as JSON (Node outputs {}); use an array to store a Map's contents as JSON and read it back.
const m = new Map<string, number>([["a", 1], ["b", 2]]);
const s = new Set<number>([3, 1, 2]);
console.log(JSON.stringify(m), JSON.stringify(s), JSON.stringify([m, s]), JSON.stringify({ m: m, s: s, n: 1 }));

interface Holder { name: string; index: Map<string, number>; seen: Set<string>; count: number }
const h: Holder = { name: "h", index: m, seen: new Set(["x"]), count: 2 };
console.log(JSON.stringify(h), JSON.stringify(h, null, 1));

function mapToPairs(map: Map<string, number>): [string, number][] {
  const out: [string, number][] = [];
  for (const [k, v] of map) out.push([k, v]);
  return out;
}

interface Entry { key: string; value: number }
function mapToEntries(map: Map<string, number>): Entry[] {
  const out: Entry[] = [];
  for (const [k, v] of map) out.push({ key: k, value: v });
  return out;
}

m.set("c", 30);
const text = JSON.stringify(mapToEntries(m));
console.log(text);
const restored = new Map<string, number>();
for (const e of JSON.parse(text) as Entry[]) restored.set(e.key, e.value);
console.log(restored.size, restored.get("c"), restored.has("a"), [...restored.keys()].join(","));

const setText = JSON.stringify([...s]);
const setItems: number[] = JSON.parse(setText);
const setBack = new Set<number>(setItems);
console.log(setText, setBack.size, setBack.has(3), setBack.has(9));

const asRecord: Record<string, number> = {};
for (const [k, v] of m) asRecord[k] = v;
console.log(JSON.stringify(asRecord));
const fromRecord = new Map<string, number>();
const parsedRec = JSON.parse(JSON.stringify(asRecord)) as Record<string, number>;
for (const k of Object.keys(parsedRec)) fromRecord.set(k, parsedRec[k]);
console.log(fromRecord.size, fromRecord.get("b"));

const pairsText = JSON.stringify(mapToPairs(m));
console.log(pairsText);

const tuple: [string, number] = ["age", 42];
const tupleText = JSON.stringify(tuple);
console.log(tupleText, JSON.stringify({ t: tuple }), JSON.stringify([tuple, tuple]));

const frozen = ["a", "b", "c"] as const;
console.log(JSON.stringify(frozen), JSON.stringify({ levels: frozen }));
const ro: readonly number[] = [1, 2, 3];
console.log(JSON.stringify(ro), JSON.stringify(ro, null, 1).length);
