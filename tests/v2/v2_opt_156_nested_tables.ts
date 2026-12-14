export {};

// A lookup table is invariant in the middle loop only. Re-entering that
// fast copy must reload the table and resume exactly once after a side exit.
function walk(a: Uint16Array, b: Uint16Array, dst: Uint16Array, rounds: number) {
    let n = 0, sum = 0;
    for (let group = 0; group < rounds; group++) {
        const table = group & 1 ? b : a;
        for (let i = 0; i < 12; i++) {
            // A short table triggers out-of-bounds reads. Observe writes
            // before a failed read as well as an alias of the input.
            dst[0]++;
            const key = table[i & 7] | 0;
            sum += key;
            if (key & 1) {
                for (let j = 0; j < (key & 3); j++) {
                    dst[++n] = key + j;
                }
            }
        }
    }
    return [n, sum, dst[0], dst[1], dst[dst.length - 1]];
}

for (const size of [0, 5, 8]) {
    const a = new Uint16Array([3, 5, 6, 32, 255, 0, 65535, 18]);
    const b = new Uint16Array([9, 0, 5, 2, 22, 7, 8, 1]).subarray(0, size);
    console.log(walk(a, b, new Uint16Array(21), 6).join());
    console.log(walk(a, b, a, 4).join());
}
