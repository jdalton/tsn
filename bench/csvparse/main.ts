// String parsing (hand-written CSV): first build a CSV text up to a dozen MB, then scan it character by character:
// split columns on commas, split lines on newlines, hand-written number parsing (no parseInt), and finally aggregate.
// No split is used here; what is being measured is the common character-by-character scanning path.
const CHUNK_ROWS = 200;
const COLS = 6;

const rowsText: string[] = [];
let seed = 7;
for (let r = 0; r < CHUNK_ROWS; r++) {
  const fields: string[] = [];
  for (let c = 0; c < COLS; c++) {
    seed = (seed * 48271) % 2147483647;
    fields.push("" + (seed % 10000));
  }
  rowsText.push(fields.join(","));
}
const chunk = rowsText.join("\n") + "\n";
const text = chunk.repeat(15000);
const len = text.length;

let rows = 0;
let fields = 0;
let sum = 0;
let num = 0;
let neg = 0;
let firstCol = 0;
let checksum = 0;
for (let i = 0; i < len; i++) {
  const c = text.charCodeAt(i);
  if (c === 44) {
    // ','
    if (neg === 1) sum = (sum - num) % 1000000007;
    else sum = (sum + num) % 1000000007;
    fields++;
    num = 0;
    neg = 0;
  } else if (c === 10) {
    // '\n'
    if (neg === 1) sum = (sum - num) % 1000000007;
    else sum = (sum + num) % 1000000007;
    fields++;
    if (firstCol === 0) firstCol = num;
    checksum = (checksum + firstCol) % 1000000007;
    rows++;
    num = 0;
    neg = 0;
    firstCol = 0;
  } else if (c === 45) {
    // '-'
    neg = 1;
  } else {
    num = num * 10 + (c - 48);
  }
}

console.log("csvparse", rows, fields, sum, checksum, len, chunk.length);
