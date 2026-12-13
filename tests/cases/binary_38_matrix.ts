// Float64Array as a matrix: multiplication, transpose, identity, determinant.
class Matrix {
  data: Float64Array;
  rows: number;
  cols: number;
  constructor(rows: number, cols: number, values?: number[]) {
    this.rows = rows;
    this.cols = cols;
    this.data = values ? new Float64Array(values) : new Float64Array(rows * cols);
  }
  get(r: number, c: number): number {
    return this.data[r * this.cols + c];
  }
  set(r: number, c: number, v: number): void {
    this.data[r * this.cols + c] = v;
  }
  row(r: number): Float64Array {
    return this.data.subarray(r * this.cols, (r + 1) * this.cols);
  }
  mul(other: Matrix): Matrix {
    const out = new Matrix(this.rows, other.cols);
    for (let i = 0; i < this.rows; i++)
      for (let j = 0; j < other.cols; j++) {
        let s = 0;
        for (let k = 0; k < this.cols; k++) s += this.get(i, k) * other.get(k, j);
        out.set(i, j, s);
      }
    return out;
  }
  transpose(): Matrix {
    const out = new Matrix(this.cols, this.rows);
    for (let i = 0; i < this.rows; i++) for (let j = 0; j < this.cols; j++) out.set(j, i, this.get(i, j));
    return out;
  }
  print(): void {
    for (let r = 0; r < this.rows; r++) console.log(this.row(r).join(" "));
  }
}
function identity(n: number): Matrix {
  const m = new Matrix(n, n);
  for (let i = 0; i < n; i++) m.set(i, i, 1);
  return m;
}
function det3(m: Matrix): number {
  const d = m.data;
  return d[0] * (d[4] * d[8] - d[5] * d[7]) - d[1] * (d[3] * d[8] - d[5] * d[6]) + d[2] * (d[3] * d[7] - d[4] * d[6]);
}
const a = new Matrix(2, 3, [1, 2, 3, 4, 5, 6]);
const b = new Matrix(3, 2, [7, 8, 9, 10, 11, 12]);
a.mul(b).print();
b.mul(a).print();
a.transpose().print();
console.log(a.mul(identity(3)).data.join(","), identity(2).mul(a).data.every((v, i) => v === a.data[i]));
const m3 = new Matrix(3, 3, [2, 0, 1, 1, 3, 2, 1, 1, 1]);
console.log(det3(m3), det3(identity(3)), det3(m3.transpose()), det3(m3.mul(m3)));
// Modifying a row (sub-view) changes the matrix itself.
m3.row(1).fill(0);
m3.row(2).set([0.5, 0.25, 0.125]);
m3.print();
// Power: Fibonacci.
let fib = new Matrix(2, 2, [1, 1, 1, 0]);
let acc = identity(2);
for (let i = 0; i < 30; i++) acc = acc.mul(fib);
console.log(acc.get(0, 1), acc.get(0, 0));
fib = fib.mul(fib);
console.log(fib.data.join(","));
