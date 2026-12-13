// Testing generics and arrays: Page<T> pagination wrapper, chunk slicing; iterate over all pages and aggregate scores.
interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
}
interface Score {
  id: number;
  score: number;
  category: string;
}
function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const sliced: T[] = [];
  const start = page * pageSize;
  for (let i = start; i < start + pageSize && i < items.length; i++) {
    sliced.push(items[i]);
  }
  return {
    items: sliced,
    page,
    pageSize,
    total: items.length,
    hasNext: (page + 1) * pageSize < items.length,
  };
}
function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  for (const item of items) {
    current.push(item);
    if (current.length === size) {
      chunks.push(current);
      current = [];
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}
const scores: Score[] = [];
for (let i = 0; i < 95; i++) {
  scores.push({
    id: 900 + i,
    score: (i * 29) % 101,
    category: i % 4 === 0 ? "gold" : i % 4 === 1 ? "silver" : i % 4 === 2 ? "bronze" : "none",
  });
}

let pageIndex = 0;
let visited = 0;
let pageSum = 0;
let gold = 0;
let maxScore = -1;
let firstId = -1;
let lastId = -1;
while (true) {
  const page = paginate(scores, pageIndex, 12);
  visited++;
  for (const item of page.items) {
    pageSum += item.score;
    if (item.category === "gold") gold++;
    if (item.score > maxScore) maxScore = item.score;
    if (firstId < 0) firstId = item.id;
    lastId = item.id;
  }
  console.log("page", page.page, "size", page.items.length, "hasNext", page.hasNext);
  if (!page.hasNext) break;
  pageIndex++;
}

const blocks = chunk(scores, 10);
let blockChecksum = 0;
for (const block of blocks) {
  blockChecksum += block.length * block[0].id;
}
console.log("pages", visited, "scoreSum", pageSum, "gold", gold, "max", maxScore);
console.log("blocks", blocks.length, "lastBlock", blocks[blocks.length - 1].length, "checksum", blockChecksum);
console.log("ids", firstId, lastId, "total", paginate(scores, 0, 12).total);
