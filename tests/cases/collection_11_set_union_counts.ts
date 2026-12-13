// Test Set union and dedup counting: merge user IDs visited over three days and count returning users.
function toSet(ids: number[]): Set<number> {
  const out = new Set<number>();
  for (const id of ids) out.add(id);
  return out;
}

const day1 = toSet([101, 102, 103, 104, 101]);
const day2 = toSet([103, 104, 105, 106, 103]);
const day3 = toSet([101, 105, 107, 103, 107]);

const union = new Set<number>();
for (const id of day1) union.add(id);
for (const id of day2) union.add(id);
for (const id of day3) union.add(id);

const rawVisits = day1.size + day2.size + day3.size;
const duplicateVisits = rawVisits - union.size;
const ids: number[] = [];
for (const id of union) ids.push(id);
ids.sort((a, b) => a - b);

console.log("day sizes " + day1.size + " " + day2.size + " " + day3.size);
console.log("union " + union.size + " raw " + rawVisits + " duplicates " + duplicateVisits);
console.log("ids " + ids.join(","));

let returning = 0;
let onceOnly = 0;
for (const id of union) {
  let days = 0;
  if (day1.has(id)) days++;
  if (day2.has(id)) days++;
  if (day3.has(id)) days++;
  if (days > 1) {
    returning++;
  } else {
    onceOnly++;
  }
}
console.log("returning " + returning + " once " + onceOnly);

let allThree = 0;
for (const id of day1) {
  if (day2.has(id) && day3.has(id)) allThree++;
}
console.log("all three " + allThree + " day1 rest " + (day1.size - allThree));

const day2New = new Set<number>();
for (const id of day2) {
  if (!day1.has(id)) day2New.add(id);
}
console.log("day2 new " + day2New.size + " new ids " + day2New.has(105));
