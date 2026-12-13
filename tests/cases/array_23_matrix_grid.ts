// Test a 2D matrix: build a grid, compute row/column sums, transpose the matrix, and compute main and anti-diagonal sums.
const rowCount = 4;
const colCount = 5;
const grid: number[][] = [];
for (let r = 0; r < rowCount; r++) {
  const row: number[] = [];
  for (let c = 0; c < colCount; c++) {
    row.push(((r * 9 + c * 13) % 40) + 1);
  }
  grid.push(row);
}

const rowSums: number[] = [];
const colSums: number[] = [];
for (let c = 0; c < colCount; c++) colSums.push(0);

let total = 0;
for (let r = 0; r < rowCount; r++) {
  let sum = 0;
  for (let c = 0; c < colCount; c++) {
    const v = grid[r][c];
    sum += v;
    colSums[c] += v;
    total += v;
  }
  rowSums.push(sum);
}

const transposed: number[][] = [];
for (let c = 0; c < colCount; c++) {
  const row: number[] = [];
  for (let r = 0; r < rowCount; r++) {
    row.push(grid[r][c]);
  }
  transposed.push(row);
}

let diag = 0;
let antiDiag = 0;
const diagLen = Math.min(rowCount, colCount);
for (let i = 0; i < diagLen; i++) {
  diag += grid[i][i];
  antiDiag += grid[i][colCount - 1 - i];
}

let rowCheck = 0;
for (const s of rowSums) rowCheck += s;
let colCheck = 0;
for (const s of colSums) colCheck += s;

console.log("dims", rowCount, colCount, "total", total);
console.log("rowSums", rowSums.join(","), "rowCheck", rowCheck);
console.log("colSums", colSums.join(","), "colCheck", colCheck);
console.log("top", grid[0].join(","), "bottom", grid[rowCount - 1].join(","));
console.log("transposed", transposed.length, transposed[0].length, transposed[0].join(","));
console.log("diag", diag, "anti", antiDiag, "sumOk", rowCheck === total && colCheck === total);
