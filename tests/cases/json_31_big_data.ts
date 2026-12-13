// Testing somewhat larger data: generating, outputting, parsing, and aggregating thousands of records; long strings and long arrays.
interface Row { id: number; name: string; score: number; tags: string[]; active: boolean }

const rows: Row[] = [];
for (let i = 0; i < 2000; i++) {
  const tags: string[] = [];
  for (let t = 0; t < i % 4; t++) tags.push("t" + ((i * 7 + t) % 13));
  rows.push({ id: i, name: "row-" + i, score: (i * 37) % 101 + i / 8, tags: tags, active: i % 3 === 0 });
}
const text = JSON.stringify(rows);
console.log(text.length, text.slice(0, 80), text.slice(text.length - 60));

const back = JSON.parse(text) as Row[];
let total = 0;
let active = 0;
let tagCount = 0;
let longest = "";
for (const r of back) {
  total += r.score;
  if (r.active) active++;
  tagCount += r.tags.length;
  if (r.name.length > longest.length) longest = r.name;
}
console.log(back.length, total, active, tagCount, longest);
console.log(JSON.stringify(back) === text, JSON.stringify(back[1999]), JSON.stringify(back[0]));

const dyn: unknown = JSON.parse(text);
let dynTotal = 0;
if (Array.isArray(dyn)) {
  for (const item of dyn) dynTotal += item.score;
  console.log(dyn.length, dynTotal === total, JSON.stringify(dyn[1000]));
}

const pretty = JSON.stringify(rows.slice(0, 50), null, 2);
console.log(pretty.length, pretty.split("\n").length, JSON.stringify(JSON.parse(pretty)) === JSON.stringify(rows.slice(0, 50)));

let long = "";
for (let i = 0; i < 5000; i++) long += "ab\"c\\d\n"[i % 7];
const longText = JSON.stringify(long);
const longBack: string = JSON.parse(longText);
console.log(long.length, longText.length, longBack === long);

const nums: number[] = [];
for (let i = 0; i < 10000; i++) nums.push(i % 7 === 0 ? i / 7 + 0.5 : -i);
const numsText = JSON.stringify(nums);
const numsBack = JSON.parse(numsText) as number[];
let diff = 0;
for (let i = 0; i < nums.length; i++) if (nums[i] !== numsBack[i]) diff++;
console.log(numsText.length, numsBack.length, diff);

const index: Record<string, number> = {};
for (const r of back) index[r.name] = r.id;
const indexText = JSON.stringify(index);
const indexBack = JSON.parse(indexText) as Record<string, number>;
console.log(indexText.length, Object.keys(indexBack).length, indexBack["row-1234"], indexBack["row-0"]);
