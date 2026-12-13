// The first test program of the vertical slice: mimicking backend work of "parsing a batch of records into objects, filtering, and aggregating".
interface Point { x: number; y: number; label: string }
interface Summary { count: number; sumX: number; sumY: number; longest: number }

function makePoint(i: number): Point {
  return { x: i % 97, y: (i * 7) % 89, label: "p" + (i % 1000) };
}

// Each batch's temporary arrays and intermediate objects are used only within this function.
function processBatch(start: number, size: number, keep: Point[]): Summary {
  const batch: Point[] = [];
  for (let i = 0; i < size; i++) {
    batch.push(makePoint(start + i));
  }
  const s: Summary = { count: 0, sumX: 0, sumY: 0, longest: 0 };
  for (const p of batch) {
    const scaled = { x: p.x * 2, y: p.y * 3 };
    if (scaled.x > scaled.y) {
      s.count++;
      s.sumX += scaled.x;
      s.sumY += scaled.y;
      if (p.label.length > s.longest) s.longest = p.label.length;
    }
  }
  // Each batch leaves one, put into a long-lived array.
  keep.push(batch[size - 1]);
  return s;
}

function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

const kept: Point[] = [];
let total = 0;
let sx = 0;
let sy = 0;
let longest = 0;
for (let b = 0; b < 2000; b++) {
  const s = processBatch(b * 1000, 1000, kept);
  total += s.count;
  sx += s.sumX;
  sy += s.sumY;
  if (s.longest > longest) longest = s.longest;
}
console.log("count", total, "sumX", sx, "sumY", sy, "longest", longest);
console.log(`kept ${kept.length} last ${kept[kept.length - 1].label} fib ${fib(30)}`);
console.log(0.1 + 0.2, 1 / 3, 1e21, 5 % 3, 7 / 2);
