// es-toolkit zip: generic overloads `zip<T, U>(a: T[], b: U[]): Array<[T, U]>` over one generic implementation `zip<T>(...arrs: T[][]): T[][]`
export function zip<T>(arr1: readonly T[]): Array<[T]>;
export function zip<T, U>(arr1: readonly T[], arr2: readonly U[]): Array<[T, U]>;
export function zip<T, U, V>(arr1: readonly T[], arr2: readonly U[], arr3: readonly V[]): Array<[T, U, V]>;
export function zip<T>(...arrs: Array<readonly T[]>): T[][];
export function zip<T>(...arrs: Array<readonly T[]>): T[][] {
  let rowCount = 0;
  for (let i = 0; i < arrs.length; i++) {
    if (arrs[i].length > rowCount) rowCount = arrs[i].length;
  }
  const columnCount = arrs.length;
  const result = Array(rowCount);
  for (let i = 0; i < rowCount; ++i) {
    const row = Array(columnCount);
    for (let j = 0; j < columnCount; ++j) row[j] = arrs[j][i];
    result[i] = row;
  }
  return result;
}
console.log(JSON.stringify(zip([1, 2, 3], ['a', 'b'])));
const z = zip([1, 2], ['x', 'y'], [true, false]);
console.log(z[1][0] + 1, z[1][1].toUpperCase(), z[0][2] === true, z.length);
console.log(JSON.stringify(zip([5, 6])), JSON.stringify(zip([1], [2], [3], [4])));
const p: [number, string] = zip([7], ['q'])[0];
console.log(p[0] * 2, p[1] + '!');
