export {};

// A cursor can pass straight from an outer header into an inner loop.
// Empty groups, a failed store and slow re-entry must all preserve it.
function scatter(groups: Uint8Array, dst: Uint8Array, start: number) {
  let j = start;
  for (let i = 0; i < groups.length; i++) {
    let count = groups[i];
    while (count > 0) {
      dst[j++] = count--;
    }
  }
  return [j, 1 / j, ...dst].join(",");
}

// An offset from the same outer cursor is not a direct transfer. With
// j = 2^51 + 2 the sum rounds from 2^53 + 1 before the failed access.
function shifted(groups: Uint8Array, dst: Uint8Array, start: number, w: number) {
  let j = start, acc = 0;
  for (let i = 0; i < groups.length; i++) {
    let count = groups[i];
    j += 3;
    while (count > 0) {
      acc ^= ((j + j) + (j + w)) | 0;
      dst[j++] = count--;
    }
  }
  return acc;
}

const big = Number("2251799813685247");
for (const groups of [new Uint8Array([0]), new Uint8Array([1, 0, 3, 2])]) {
  for (const start of [0, -0, -1, 1, 0.5, NaN, Infinity, big, big + 1, -big - 1]) {
    console.log(scatter(groups, new Uint8Array(4), start));
  }
}
console.log(shifted(new Uint8Array([1]), new Uint8Array(4), big, big - 4));
