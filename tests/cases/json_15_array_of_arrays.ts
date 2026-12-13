// Testing arrays of arrays: numeric matrices, string tables, three-level nesting, rows of differing lengths, parsed into typed arrays then computed on and output again.
const matrix = JSON.parse("[[1,2,3],[4,5,6],[7,8,9]]") as number[][];
let trace = 0;
for (let i = 0; i < matrix.length; i++) trace += matrix[i][i];
console.log(matrix.length, matrix[0].length, trace, matrix[2][0] + matrix[0][2]);

function transpose(m: number[][]): number[][] {
  const out: number[][] = [];
  for (let c = 0; c < m[0].length; c++) {
    const row: number[] = [];
    for (let r = 0; r < m.length; r++) row.push(m[r][c]);
    out.push(row);
  }
  return out;
}
console.log(JSON.stringify(transpose(matrix)));
console.log(JSON.stringify(matrix, null, 1));

const table: string[][] = JSON.parse('[["name","qty"],["apple","3"],["pear","10"],[]]');
for (const row of table) console.log(row.length, row.join("|"));
console.log(JSON.stringify(table));

const cube = JSON.parse("[[[1],[2,3]],[[4,5,6]],[]]") as number[][][];
let cells = 0;
let total = 0;
for (const plane of cube) for (const row of plane) for (const v of row) {
  cells++;
  total += v;
}
console.log(cube.length, cells, total, JSON.stringify(cube));

const ragged: number[][] = [[], [1], [1, 2], [1, 2, 3]];
const raggedBack = JSON.parse(JSON.stringify(ragged)) as number[][];
console.log(raggedBack.map((r) => r.length).join(","), JSON.stringify(raggedBack) === JSON.stringify(ragged));
raggedBack[0].push(99);
console.log(ragged[0].length, raggedBack[0].length);

interface Cell { v: number }
const grid: Cell[][] = [[{ v: 1 }, { v: 2 }], [{ v: 3 }]];
const gridText = JSON.stringify(grid);
const gridBack: Cell[][] = JSON.parse(gridText);
console.log(gridText, gridBack[0][1].v + gridBack[1][0].v);

const big: number[][] = [];
for (let i = 0; i < 20; i++) {
  const row: number[] = [];
  for (let j = 0; j < 20; j++) row.push(i * j);
  big.push(row);
}
const bigBack = JSON.parse(JSON.stringify(big)) as number[][];
let diag = 0;
for (let i = 0; i < 20; i++) diag += bigBack[i][i];
console.log(bigBack.length, bigBack[19].length, diag, JSON.stringify(big).length);

const nullable = JSON.parse("[[1,null],[null],[]]") as (number | null)[][];
let nulls = 0;
for (const row of nullable) for (const v of row) if (v === null) nulls++;
console.log(nulls, JSON.stringify(nullable));
