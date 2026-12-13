// Testing constrained generics: T extends { id: number }; merge multiple batches of records by id, with later writes overriding earlier ones.
interface Row {
  id: number;
  value: number;
  tag: string;
}

interface Indexed {
  id: number;
}

function indexById<T extends Indexed>(rows: T[]): T[] {
  const kept: T[] = [];
  for (const row of rows) {
    let replaced = false;
    for (let i = 0; i < kept.length; i++) {
      if (kept[i].id === row.id) {
        kept[i] = row;
        replaced = true;
        break;
      }
    }
    if (!replaced) kept.push(row);
  }
  return kept;
}

function maxId<T extends Indexed>(rows: T[]): number {
  let max = -1;
  for (const row of rows) {
    if (row.id > max) max = row.id;
  }
  return max;
}

function idChecksum<T extends Indexed>(rows: T[]): number {
  let sum = 0;
  for (const row of rows) {
    sum = (sum * 31 + row.id) % 1000003;
  }
  return sum;
}

function makeBatch(start: number, size: number, tag: string): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < size; i++) {
    const id = (start + i) % 50;
    rows.push({ id, value: (id * 17 + i * 13) % 1000, tag });
  }
  return rows;
}

const all: Row[] = [];
for (let b = 0; b < 8; b++) {
  const batch = makeBatch(b * 7, 30, "b" + b);
  for (const row of batch) all.push(row);
}
const merged = indexById(all);
const sorted = indexById(merged);
let valueSum = 0;
let tagged = 0;
for (const row of sorted) {
  valueSum += row.value;
  if (row.tag !== "b0") tagged++;
}
console.log("raw", all.length, "merged", merged.length, "maxId", maxId(merged));
console.log("valueSum", valueSum, "tagged", tagged, "checksum", idChecksum(merged));
console.log("first", sorted[0].id, sorted[0].tag, "last", sorted[sorted.length - 1].id, sorted[sorted.length - 1].tag);
