export {};

// A new view per group, sometimes overlapping the destination. Short views
// force an exit after the increment. A fractional value can leave after a
// successful load, and the next iteration carries the updated sum.
function groups(a: Float64Array, b: Float64Array, dst: Float64Array, rounds: number) {
    let sum = 0, hash = 0;
    for (let group = 0; group < rounds; group++) {
        const table = group & 1 ? b : a;
        for (let i = 0; i < 6; i++) {
            dst[0]++;
            const key = table[i & 3];
            hash ^= key | 0;
            sum += key;
            if (key !== key) sum = 0;
            for (let j = 0; j < (key & 3); j++) {
                dst[j + 1] = sum + j;
            }
        }
    }
    return [sum, hash, dst[0], dst[1], dst[2], dst[3]].join();
}

// The numeric key -0 reads slot zero. As a value it must retain its sign.
function signs(values: Float64Array, data: Int32Array) {
    let last = 1, hash = 0;
    for (let i = 0; i < values.length; i++) {
        last = values[i];
        hash = ((hash << 1) ^ (last | 0) ^ (data[last] | 0)) | 0;
    }
    return [1 / last, hash].join();
}

const data = new Int32Array([11, 37, 17]);
for (const x of [0, -0, 0.5, -0.5, Number.MIN_VALUE, NaN, Infinity, -Infinity,
                 -(2 ** 51), 2 ** 51 - 1, 2 ** 51, 2 ** 53, -(2 ** 63), 2 ** 63]) {
    console.log(signs(new Float64Array([1, x, 2, x]), data));
}
for (const size of [0, 1, 3, 4]) {
    for (let alias = 0; alias < 3; alias++) {
        const a = new Float64Array([3, 1.5, -0, 2, 1, 7]);
        const b = a.subarray(2, 2 + size);
        const dst = alias === 0 ? new Float64Array(4) : alias === 1 ? a : a.subarray(1, 5);
        console.log(groups(a, b, dst, 5));
    }
}
