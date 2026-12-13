// Test length and paging: split order ids into fixed-size pages, counting page count, last-page size, and first/last values.
const ids: number[] = [];
for (let i = 1; i <= 23; i++) {
  ids.push(1000 + i);
}
const pageSize = 7;
const pageCount = Math.ceil(ids.length / pageSize);

const sizes: number[] = [];
let seen = 0;
let checksum = 0;
for (let p = 0; p < pageCount; p++) {
  let size = 0;
  for (let j = 0; j < pageSize; j++) {
    const idx = p * pageSize + j;
    if (idx >= ids.length) break;
    size++;
    checksum += ids[idx];
  }
  sizes.push(size);
  seen += size;
}

const lastPage = sizes[sizes.length - 1];
const fullPages = pageCount - 1;
const fullCapacity = fullPages * pageSize;
const lastStart = fullCapacity;
const lastEnd = ids.length - 1;

let sizeSum = 0;
for (const s of sizes) sizeSum += s;

console.log("items", ids.length, "pageSize", pageSize, "pages", pageCount);
console.log("sizes", sizes.join(","), "sizeSum", sizeSum);
console.log("seen", seen, "checksum", checksum);
console.log("fullPages", fullPages, "capacity", fullCapacity, "lastPage", lastPage);
console.log("lastRange", ids[lastStart], ids[lastEnd], "empty", ids.length === 0);
