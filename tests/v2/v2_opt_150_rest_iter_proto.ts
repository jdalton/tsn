// Soundness check for Batch 3: patching Array.prototype[Symbol.iterator] in plain sight
// must disable `rest_iter` and `AppendSpread` fast modeling cleanly (no stack-escape under TSN2_VERIFY + GC_STRESS).

const origIter = Array.prototype[Symbol.iterator];
const observed: number[] = [];

Array.prototype[Symbol.iterator] = function (this: any[]) {
  observed.push(this.length);
  return origIter.call(this);
};

function sumViaForOf(...nums: number[]): number {
  let s = 0;
  for (const x of nums) s += x;
  return s;
}

function callExplicitIter(...nums: number[]): number {
  const it = nums[Symbol.iterator]();
  let s = 0;
  while (true) {
    const r = it.next();
    if (r.done) break;
    s += r.value;
  }
  return s;
}

const r1 = sumViaForOf(1, 2, 3, 4);
const r2 = callExplicitIter(10, 20, 30);
const arr = [5, 6];
const spread = [...arr, 7];

Array.prototype[Symbol.iterator] = origIter;

console.log("r1:", r1, "r2:", r2, "spread:", spread.join(","), "obs_explicit:", observed.includes(3));
