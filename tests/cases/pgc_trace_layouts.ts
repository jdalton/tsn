// Precise heap tracing (docs/REPORT-pgc.md): class instances traced from their descriptors (pointer fields mixed with
// numbers / booleans, inherited fields, method-valued fields, closure-converted classes), number arrays and hash index
// tables allocated pointerless. Enough allocation to run many collections in the GC build (tests/run.sh with TSN_GC=1).
class Node2 {
  left: Node2 | null;
  weight: number;
  right: Node2 | null;
  name: string;
  live: boolean;
  constructor(l: Node2 | null, w: number, r: Node2 | null, name: string) {
    this.left = l; this.weight = w; this.right = r; this.name = name; this.live = true;
  }
  sum(): number {
    return this.weight + (this.left ? this.left.sum() : 0) + (this.right ? this.right.sum() : 0);
  }
}
class Tagged extends Node2 {
  tags: string[];
  scores: number[];
  constructor(l: Node2 | null, w: number, r: Node2 | null) {
    super(l, w, r, "t" + w);
    this.tags = [];
    this.scores = [];
    for (let i = 0; i < 4; i++) { this.tags.push("tag-" + (w + i)); this.scores.push(w * i + 0.5); }
  }
}
function build(d: number, w: number): Node2 {
  if (d === 0) return new Tagged(null, w, null);
  return new Node2(build(d - 1, w * 2), w, build(d - 1, w * 2 + 1), "n" + d);
}
function makeCounter(start: number) {
  class Counter {
    n: number;
    label: string;
    constructor() { this.n = start; this.label = "c" + start; }
    inc(): number { return ++this.n; }
  }
  return new Counter();
}
let keep: Node2[] = [];
let total = 0;
const nums: number[] = [];
const index = new Map<string, Node2>();
for (let round = 0; round < 60; round++) {
  const t = build(8, round);
  total += t.sum();
  if (round % 10 === 0) keep.push(t);
  index.set("r" + round, t);
  for (let i = 0; i < 2000; i++) nums.push(i * 1.5 + round);
  const garbage: Node2[] = [];
  for (let i = 0; i < 3000; i++) garbage.push(new Node2(null, i, null, "g" + i));
  total += garbage.length;
  const c = makeCounter(round);
  c.inc();
  total += c.n;
}
let check = 0;
for (const t of keep) check += t.sum();
let tagged = 0;
let walk: Node2 | null = keep[keep.length - 1];
while (walk && walk.left) walk = walk.left;
if (walk instanceof Tagged) tagged = walk.tags.length + walk.scores[3];
let s = 0;
for (let i = 0; i < nums.length; i += 997) s += nums[i];
console.log(total, check, tagged, s, nums.length, index.size, index.get("r42")!.name, (index.get("r7")!.left as Node2).name);
