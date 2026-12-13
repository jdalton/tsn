// Test nested arrays: each batch is a row of variable-length readings; sum row by row and find the largest batch and the global mean.
const batches: number[][] = [];
for (let b = 0; b < 6; b++) {
  const row: number[] = [];
  const width = 3 + (b % 3);
  for (let i = 0; i < width; i++) {
    row.push(((b * 31 + i * 17) % 50) + 10);
  }
  batches.push(row);
}

const rowSums: number[] = [];
const widths: number[] = [];
const firsts: number[] = [];
const lasts: number[] = [];
let grand = 0;
let cells = 0;
let maxSum = 0;
let maxAt = 0;
for (let b = 0; b < batches.length; b++) {
  const row = batches[b];
  widths.push(row.length);
  firsts.push(row[0]);
  lasts.push(row[row.length - 1]);
  let sum = 0;
  for (const v of row) {
    sum += v;
    cells++;
  }
  rowSums.push(sum);
  grand += sum;
  if (sum > maxSum) {
    maxSum = sum;
    maxAt = b;
  }
}

let check = 0;
for (const s of rowSums) check += s;
const mean = Math.floor(grand / cells);
const widest = widths[2];

console.log("batches", batches.length, "widths", widths.join(","), "cells", cells);
console.log("rowSums", rowSums.join(","), "grand", grand, "check", check);
console.log("max", maxAt, maxSum, "mean", mean, "widest", widest);
console.log("firsts", firsts.join(","), "lasts", lasts.join(","));
console.log("nested", batches[2][2], batches[5][batches[5].length - 1], "balanced", check === grand);
