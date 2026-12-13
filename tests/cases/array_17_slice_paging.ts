// Test slice paging: cut sub-arrays by a fixed page size and sum them, and check negative indices and empty slices.
const ids: number[] = [];
for (let i = 0; i < 23; i++) {
  ids.push(5000 + i);
}
const pageSize = 6;
const pageCount = Math.ceil(ids.length / pageSize);

const pageSums: number[] = [];
let pageTotal = 0;
for (let p = 0; p < pageCount; p++) {
  const page = ids.slice(p * pageSize, (p + 1) * pageSize);
  let sum = 0;
  for (const v of page) sum += v;
  pageSums.push(sum);
  pageTotal += sum;
}

let idTotal = 0;
for (const v of ids) idTotal += v;

const tail = ids.slice(-4);
const head = ids.slice(0, 3);
const empty = ids.slice(7, 7);
const withoutTail = ids.slice(0, -5);
const lastPage = ids.slice(pageCount * pageSize - pageSize);

let tailSum = 0;
for (const v of tail) tailSum += v;
let headSum = 0;
for (const v of head) headSum += v;

console.log("ids", ids.length, "pages", pageCount, "sizes", pageSums.length);
console.log("pageSums", pageSums.join(","), "pageTotal", pageTotal, "idTotal", idTotal);
console.log("head", head.join(","), headSum, "tail", tail.join(","), tailSum);
console.log("empty", empty.length, "withoutTail", withoutTail.length, withoutTail[withoutTail.length - 1]);
console.log("lastPage", lastPage.length, lastPage[0], lastPage[lastPage.length - 1]);
console.log("coverAll", pageTotal === idTotal, "lastFull", lastPage.length === pageSize);
