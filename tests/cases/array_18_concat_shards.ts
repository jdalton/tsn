// Test concat merging shards: concatenate three warehouses' shipment series into one total series, then verify boundaries and totals.
const shardA: number[] = [];
const shardB: number[] = [];
const shardC: number[] = [];
for (let i = 0; i < 7; i++) shardA.push(10 + i * 3);
for (let i = 0; i < 5; i++) shardB.push(100 + i * 7);
for (let i = 0; i < 9; i++) shardC.push(1000 + i * 11);

const all = shardA.concat(shardB, shardC);
const empty: number[] = [];
const unchanged = all.concat(empty);

let sumA = 0;
for (const v of shardA) sumA += v;
let sumB = 0;
for (const v of shardB) sumB += v;
let sumC = 0;
for (const v of shardC) sumC += v;
let sumAll = 0;
for (const v of all) sumAll += v;

const labelsA: string[] = ["wh", "east"];
const labelsB: string[] = ["west", "north"];
const labels = labelsA.concat(labelsB, ["south"]);

const boundaryA = shardA.length;
const boundaryB = shardA.length + shardB.length;

console.log("counts", shardA.length, shardB.length, shardC.length, all.length);
console.log("sums", sumA, sumB, sumC, sumAll, "match", sumA + sumB + sumC === sumAll);
console.log("borders", all[boundaryA - 1], all[boundaryA], all[boundaryB - 1], all[boundaryB]);
console.log("empty", unchanged.length, "labels", labels.join("-"), labels.length);
console.log("tail", all[all.length - 1], "first", all[0], "ascending", all[0] < all[all.length - 1]);
