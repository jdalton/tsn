export {};
// Module-level numeric & TypedArray globals read and mutated in hot loops,
// including initialization after `new TypedArray(...)`, plus soundness checks
// for non-number reassignment, cross-function mutation, and read-before-init / TDZ.

// --- 1. Soundness: read-before-init via direct call, class ctor, getter, and valueOf ---
function readLateVar(): any {
  return lateVar;
}
console.log("early-var", readLateVar());
var lateVar: any = 42;
console.log("after-var", readLateVar());

// Uninitialized `let` read before assignment (must stay boxed, seeing `undefined`, not `0`)
let deferredNum: any;
function readDeferred(): any {
  return deferredNum;
}
console.log("pre-deferred", readDeferred());

class PreInitCtor {
  seen: any;
  constructor() {
    this.seen = afterCtor;
  }
}
const preCtor = new PreInitCtor();
console.log("pre-ctor", preCtor.seen);
var afterCtor: any = 7;
console.log("post-ctor", new PreInitCtor().seen);

const getterHolder = {
  get x(): any {
    return afterGetter;
  },
};
console.log("pre-getter", getterHolder.x);
var afterGetter: any = 11;
console.log("post-getter", getterHolder.x);

const valOfObj = {
  valueOf(): number {
    return typeof afterValOf === "number" ? afterValOf : -1;
  },
};
console.log("pre-valueof", +valOfObj);
var afterValOf: any = 19;
console.log("post-valueof", +valOfObj);

deferredNum = 123;
console.log("after-deferred", readDeferred());

// Hoisted function referencing a `let` global, only invoked AFTER initialization:
// proves safe unboxing after `new Uint8Array(...)` without misclassifying earlier calls.
function readPostInit(): number {
  return postInitNum;
}
const preAllocBuf = new Uint8Array(16);
preAllocBuf[0] = 5;
let postInitNum = 100 + preAllocBuf[0];
console.log("post-init", readPostInit());

// --- 2. Module-level TypedArrays + numeric globals initialized after allocations ---
const tableU32 = new Uint32Array(256);
const scratchU16 = new Uint16Array(256);
let base = 100;
let cursor = 0;

function seedTables(): void {
  for (let i = 0; i < tableU32.length; i++) {
    tableU32[i] = (i * 2654435761) >>> 0;
    scratchU16[i] = (i * 17) & 0xffff;
  }
}
seedTables();

function hotAccumulate(data: Uint8Array): number {
  let acc = 0;
  for (let i = 0; i < data.length; i++) {
    const idx = (data[i] + base) & 255;
    acc = (acc + tableU32[idx] + scratchU16[idx]) | 0;
    if (cursor < tableU32.length) {
      tableU32[cursor] = (tableU32[cursor] ^ acc) >>> 0;
      cursor++;
    }
  }
  base += data.length;
  return acc;
}

const input = new Uint8Array(1024);
for (let i = 0; i < input.length; i++) input[i] = (i * 31 + 7) & 255;
const r1 = hotAccumulate(input);
cursor = 0;
const r2 = hotAccumulate(input);
console.log("hot", r1, r2, base, cursor, tableU32.length, scratchU16.length);

// --- 3. Soundness: module numeric global mutated inside a called function ---
let sharedCount = 0;
function bumpShared(delta: number): void {
  sharedCount += delta;
}
let loopSum = 0;
for (let i = 0; i < 50; i++) {
  if ((i & 3) === 0) bumpShared(i);
  loopSum += sharedCount;
}
console.log("shared-mut", sharedCount, loopSum);

// --- 4. Soundness: module global reassigned to non-number ---
let polyGlobal: any = 10;
function flipPoly(asStr: boolean): void {
  if (asStr) polyGlobal = "tag:" + polyGlobal;
  else polyGlobal = polyGlobal + 5;
}
let polyLog = "";
for (let i = 0; i < 4; i++) {
  flipPoly(i === 2);
  polyLog += typeof polyGlobal + "=" + String(polyGlobal) + ";";
}
console.log("poly", polyLog);
