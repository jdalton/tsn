// new Array(n) / Array(n) sets the length, and the immediately following loop writes every position (es-toolkit's chunk, zip, range, times)
function chunk<T>(arr: readonly T[], size: number): T[][] {
  const chunkLength = Math.ceil(arr.length / size);
  const result: T[][] = Array(chunkLength);
  for (let index = 0; index < chunkLength; index++) {
    const start = index * size;
    const end = start + size;
    result[index] = arr.slice(start, end);
  }
  return result;
}

function zip<T>(...arrs: Array<readonly T[]>): T[][] {
  let rowCount = 0;
  for (let i = 0; i < arrs.length; i++) {
    if (arrs[i].length > rowCount) {
      rowCount = arrs[i].length;
    }
  }
  const columnCount = arrs.length;
  const result = Array(rowCount);
  for (let i = 0; i < rowCount; ++i) {
    const row = Array(columnCount);
    for (let j = 0; j < columnCount; ++j) {
      row[j] = arrs[j][i];
    }
    result[i] = row;
  }
  return result;
}

function range(start: number, end: number, step = 1): number[] {
  const length = Math.max(Math.ceil((end - start) / step), 0);
  const result = new Array<number>(length);
  for (let i = 0; i < length; i++) {
    result[i] = start + i * step;
  }
  return result;
}

function squares(xs: number[]): number[] {
  const seen = new Map<number[], number[]>();
  const out: number[] = new Array(xs.length);
  seen.set(xs, out);
  for (let i = 0; i < xs.length; i += 1) {
    out[i] = xs[i] * xs[i];
  }
  return seen.get(xs)!;
}

function labels(n: number): string[] {
  const r: string[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const s = "#" + i;
    r[i] = s;
  }
  return r;
}

console.log(JSON.stringify(chunk([1, 2, 3, 4, 5], 2)));
console.log(JSON.stringify(chunk(["a", "b", "c"], 5)));
console.log(JSON.stringify(zip<number | string>([1, 2, 3], ["a", "b"])));
console.log(JSON.stringify(range(0, 10, 3)), JSON.stringify(range(5, 1)), range(0, 4).length);
console.log(squares([1, 2, 3]).join(","), labels(3).join("|"), labels(0).length);
