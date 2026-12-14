// Feed a private table of small integer deltas to an indexed access.
// A miss after the increment must not repeat the write. Keep the sum live
// after each read, including at the first out-of-range element.
function scan(base: number) {
  const values = new Uint16Array([13, 0, 5, 6, 8, 2]);
  const counts = new Int32Array(5);
  const keys = new Float64Array(5);
  const deltas = [-2, 0, 1, 3, 5];
  let total = 0;
  for (let i = 0; i < 5; i++) {
    const key = base + deltas[i];
    counts[i] = counts[i] + 1;
    const value = values[key];
    keys[i] = key / 2;
    if (value) total += value;
  }
  console.log(total, counts.join(), keys.join(), 1 / keys[1]);
}
for (const base of [2, 3, -0, -1, 0.5, 1.25, NaN, Infinity, -Infinity,
  2147483647, 4294967295, 2 ** 51 - 1, 2 ** 51, -(2 ** 51), 2 ** 53 - 1,
  2 ** 53, -(2 ** 53), 2 ** 63, 1e308]) {
  Reflect.apply(scan, undefined, [base]);
}

// Reject tables with an alias, writes or a non-integer element.
function other(base: number) {
  const values = new Uint16Array([3, 4, 8, 7, 9]);
  const deltas = [0, 1, 2];
  const alias = deltas;
  alias[1] = -1;
  const mixed = [-0, 0.5, 2 ** 53];
  let total = 0;
  for (let i = 0; i < 3; i++) {
    const k = base + deltas[i];
    total += values[k];
  }
  console.log(total);
  for (let i = 0; i < 3; i++) {
    const k = base + mixed[i];
    console.log(1 / k, values[k]);
  }
}
other(1);
other(-0);

// A negative start and a bound above the table length both require the
// ordinary array semantics, even when the elements look like integers.
function past(base: number) {
  const values = new Uint16Array([5, 6, 8, 1, 7]);
  const deltas = [-1, 0, 1];
  let total = 0;
  for (let i = -1; i < 4; i++) {
    const k = base + deltas[i];
    if (values[k]) total += values[k];
  }
  console.log(total);
}
past(1);
past(2);

// When the sum has no floating-point use in the fast copy, a miss must
// materialize it for the ordinary operation and the remaining statements.
function resume(base: number) {
  const values = new Uint8Array([5, 0, 7, 9]);
  const deltas = [-1, 0, 2, 4];
  const counts = new Int32Array(4);
  for (let i = 0; i < 4; i++) {
    const k = base + deltas[i];
    counts[i] = counts[i] + 1;
    if (values[k]) continue;
    console.log("miss", k, k / 3);
  }
  console.log(counts.join());
}
for (const base of [1, 0, -1, 0.5, 2 ** 51 - 1, 2 ** 53]) {
  Reflect.apply(resume, undefined, [base]);
}

// An exception in the outer loop must not weaken the bound on re-entry.
// The sign bit on the first delta must survive conversion to the wider index.
function nested(bases: number[]) {
  const values = new Uint16Array([3, 5, 7, 11]);
  const deltas = [-2147483648, -2147483647, 1, 2147483647];
  const visits = new Uint32Array(4);
  const last = new Float64Array(4);
  let sum = 0;
  let caught = 0;
  for (let j = 0; j < bases.length; ++j) {
    try {
      if (j === 1) throw new Error("skip");
      const base = bases[j];
      for (let i = 0; i < 4; ++i) {
        const index = base + deltas[i];
        visits[i] += 1;
        last[i] = index;
        if (values[index]) sum += values[index];
      }
    } catch {
      ++caught;
      continue;
    }
  }
  console.log(sum, caught, visits.join(), last.join());
}
nested([2147483648, 0, 2147483649, -2147483647, 0.5, 0]);
nested([NaN, 0, -Infinity, 2 ** 51 - 1, 2 ** 53]);
