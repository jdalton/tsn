export {};

// Convergence depends on the interval, even for unordered or sparse data.
// Return both bounds to keep them live on the exit and on either slow path.
function seek(values: any, low: any, high: any, needle: any) {
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (values[mid] > needle) high = mid;
    else low = mid + 1;
  }
  return [low, high];
}

function probe(id: number) {
  const values: any = [1, 3, 5, 7, 9, 11, 13, 15];
  let low: any = 0, high: any = values.length, needle: any = 5.25;
  let events = "";
  const obj = { valueOf() {
    events += "V";
    if (id === 7) throw 71;
    if (id === 8) values.length = 1;
    return 2;
  } };

  // Index 2 is visited after a successful read at 4. A getter or coercion
  // can throw or replace the buffer before the next iteration.
  if (id >= 3 && id <= 6) delete values[2];
  if (id >= 4 && id <= 6) {
    Object.setPrototypeOf(values, { get 2() {
      events += "G";
      if (id === 6) throw 61;
      if (id === 5) { values.length = 100; values[3] = 1; }
      return obj;
    } });
  }
  if (id >= 7 && id <= 9) values[2] = obj;
  if (id === 1) values[4] = -1;
  if (id === 2) values[2] = NaN;
  if (id === 10) low = -0;
  if (id === 11) high = -0;
  if (id === 12) low = .5;
  if (id === 13) high = 6.5;
  if (id === 14) needle = NaN;
  if (id === 15) needle = Infinity;
  if (id === 16) low = NaN;
  if (id === 17) high = "8";
  if (id === 18) low = -1;
  if (id === 19) high = 0;
  if (id === 20) high = 1;
  if (id === 21) { low = -0; high = 0; }
  if (id === 22) values[2] = 5.25;
  if (id === 23) high = 9;
  if (id === 24) high = obj;
  if (id === 25) needle = obj;
  if (id === 26) { low = 7; high = 3; }
  if (id === 27) { values.length = 0; high = 0; }
  if (id === 28) values[2] = "6";
  if (id === 29) { low = 4294967294; high = 4294967295; }
  if (id === 30) { low = Infinity; high = Infinity; }
  if (id === 31) { values[4] = 2 ** 40 + .5; needle = 2 ** 40 + .25; }
  if (id === 32) high = 2n;
  if (id === 33) high = { [Symbol.toPrimitive](hint: string) {
    events += hint;
    if (hint === "default") throw 91;
    return 8;
  } };
  // The first midpoint is in bounds. The next one must use the prototype,
  // then either throw or resume with a new buffer and the updated low bound.
  if (id === 34 || id === 35) {
    high = 10;
    needle = 20;
    Object.setPrototypeOf(values, { get 8() {
      events += "G";
      if (id === 35) throw 81;
      values.length = 100;
      values[7] = 99;
      return 30;
    } });
  }
  if (id === 36) { low = 4294967294; high = 4294967296; }
  try {
    const [l, h] = seek(values, low, high, needle);
    console.log(id, events + "=", Object.is(l, -0) ? "-0" : l, Object.is(h, -0) ? "-0" : h === obj ? "same" : h);
  } catch (e) {
    console.log(id, events + "!", e instanceof TypeError ? "type" : e);
  }
}
for (let i = 0; i < 37; i++) probe(i);

// The subscript uses floor, but the comparison still needs the half.
// A slow element read or coercion must keep the original fractional value.
function compareHalf(values: any, low: any, high: any) {
  while (low < high) {
    const half = (low + high) / 2;
    const mid = Math.floor(half);
    if (values[mid] > half) high = mid;
    else low = mid + 1;
  }
  return low;
}
for (const kind of [0, 1, 2]) {
  const values: any[] = [0, 1, 2, 3.25, 4, 5, 6];
  let reads = 0;
  if (kind === 1) {
    delete values[3];
    Object.setPrototypeOf(values, { get 3() { reads++; return 3.25; } });
  }
  if (kind === 2) values[3] = { valueOf() { reads++; return 3.25; } };
  console.log("half", kind, compareHalf.call(undefined, values, 0, 7), reads);
}
