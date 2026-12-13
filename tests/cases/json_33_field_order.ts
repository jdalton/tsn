// Testing field output order: in the order declared in the type (literals are written in this order too); integer-like field names come first;
// For an interface with extends, its own fields come first and inherited ones after (with two levels, the topmost level is ordered before the middle level); a final optional field can be filled in afterwards.
interface Zed { z: number; y: number; x: number; m: { c: number; b: number; a: number } }
const zed: Zed = { z: 1, y: 2, x: 3, m: { c: 4, b: 5, a: 6 } };
console.log(JSON.stringify(zed), JSON.stringify(zed, null, 1));
const zedBack = JSON.parse(JSON.stringify(zed)) as Zed;
console.log(zedBack.x + zedBack.m.a, JSON.stringify(zedBack));

interface Mixed { b: string; 2: string; a: string; 1: string; 10: string }
const mixed: Mixed = { b: "bee", 2: "two", a: "ay", 1: "one", 10: "ten" };
console.log(JSON.stringify(mixed));

interface Base { id: number; kind: string }
interface Doc extends Base { title: string; pages: number }
interface Tagged extends Doc { tags: string[] }
const d: Doc = { title: "Intro", pages: 10, id: 1, kind: "doc" };
const t: Tagged = { tags: ["a"], id: 2, kind: "tagged", title: "Guide", pages: 3 };
console.log(JSON.stringify(d));
console.log(JSON.stringify(t));
const dBack: Doc = JSON.parse(JSON.stringify(d));
console.log(dBack.id, dBack.title, JSON.stringify(dBack) === JSON.stringify(d));

interface Note { id: number; text: string; tags: string[]; pinned?: boolean }
const n1: Note = { id: 1, text: "first", tags: [] };
const n2: Note = { id: 2, text: "second", tags: ["x"], pinned: false };
console.log(JSON.stringify(n1), JSON.stringify(n2));
n1.pinned = true;
n1.tags.push("late");
console.log(JSON.stringify(n1), JSON.stringify([n1, n2]));
const n3: Note = JSON.parse('{"id":3,"text":"third","tags":[]}');
n3.pinned = true;
console.log(JSON.stringify(n3));

console.log(JSON.stringify({ zeta: 1, alpha: 2, mid: { y: 1, x: 2 }, list: [{ q: 1, p: 2 }] }));
const shorthandB = 2;
const shorthandA = 1;
console.log(JSON.stringify({ shorthandB, shorthandA, sum: shorthandA + shorthandB }));

function makeNote(id: number, text: string): Note {
  return { id: id, text: text, tags: ["made"] };
}
const notes: Note[] = [makeNote(1, "one"), makeNote(2, "two")];
notes[1].pinned = true;
console.log(JSON.stringify(notes));

type Pair = { first: number; second: string };
const pairs: Pair[] = [{ first: 1, second: "a" }, { first: 2, second: "b" }];
console.log(JSON.stringify(pairs), JSON.stringify(pairs.map((p) => p.second + p.first)));

const asDict: Record<string, number | string> = { ...d };
console.log(JSON.stringify(asDict), Object.keys(asDict).join(","));
