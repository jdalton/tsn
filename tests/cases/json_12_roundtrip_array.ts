// Testing array round-trips: number arrays, string arrays, boolean arrays, object arrays, arrays of nullable elements, compared item by item after the round-trip.
function sameNums(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

const nums: number[] = [0, 1, -1, 2.5, 1e10, 1e-10, 123456789, 0.1 + 0.2, 4294967296, -0.000001];
const numsBack = JSON.parse(JSON.stringify(nums)) as number[];
console.log(JSON.stringify(nums));
console.log(sameNums(nums, numsBack), numsBack.length, numsBack !== nums);

const strs: string[] = ["", "a", "two words", "quote\"d", "back\\slash", "new\nline", "tab\tbed", "café", "中文"];
const strsBack = JSON.parse(JSON.stringify(strs)) as string[];
let strSame = 0;
for (let i = 0; i < strs.length; i++) if (strs[i] === strsBack[i]) strSame++;
console.log(JSON.stringify(strs));
console.log(strSame, strsBack.length);

const bools: boolean[] = [true, false, false, true];
const boolsBack: boolean[] = JSON.parse(JSON.stringify(bools));
console.log(JSON.stringify(boolsBack), boolsBack[0] && !boolsBack[1]);

const maybe: (number | null)[] = [1, null, 3, null];
const maybeBack = JSON.parse(JSON.stringify(maybe)) as (number | null)[];
let nulls = 0;
let sum = 0;
for (const m of maybeBack) {
  if (m === null) nulls++;
  else sum += m;
}
console.log(JSON.stringify(maybeBack), nulls, sum);

interface Pair { key: string; value: number }
const pairs: Pair[] = [];
for (let i = 0; i < 6; i++) pairs.push({ key: "k" + i, value: i * i });
const pairsBack = JSON.parse(JSON.stringify(pairs)) as Pair[];
console.log(pairsBack.map((p) => p.key + "=" + p.value).join(";"));
pairsBack.reverse();
pairsBack[0].value = -1;
console.log(pairs[5].value, pairsBack[0].value, JSON.stringify(pairsBack.slice(0, 2)));

const empty: number[] = JSON.parse(JSON.stringify([] as number[]));
empty.push(1);
console.log(empty.length, JSON.stringify(empty));

const withNaN: number[] = [1, NaN, Infinity, -Infinity, 2];
const text = JSON.stringify(withNaN);
const lossy = JSON.parse(text) as (number | null)[];
console.log(text, lossy.length, lossy[1] === null, lossy[4]);

let grown: number[] = [1];
for (let i = 0; i < 4; i++) {
  grown = JSON.parse(JSON.stringify(grown.concat(grown))) as number[];
}
console.log(grown.length, sameNums(grown, JSON.parse(JSON.stringify(grown)) as number[]));
