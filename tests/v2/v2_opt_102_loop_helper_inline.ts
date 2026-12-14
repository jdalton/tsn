export {};
// Loop-called single-caller & small cyclic static helper inlining with
// module-level TypedArrays, `.length`, DataView, early returns, and exceptions.

const WINDOW = 64;
const WINDOW_MASK = WINDOW - 1;
const head = new Int32Array(128);
const chain = new Uint32Array(WINDOW * 2);
const matchCache = new Uint32Array(512);
let base = 128;
let cacheCount = 0;

// Small cyclic helper called from multiple loop sites (exercises MAX_CALLEE_LOOP_CYCLIC)
function extendMatch(data: Uint8Array, pos: number, cand: number, startLen: number, maxLen: number): number {
  let len = startLen;
  while (len < maxLen && data[pos + len] === data[cand + len]) {
    len++;
  }
  return len;
}

// Single-caller cyclic helper with inner loops & module globals (exercises MAX_CALLEE_SINGLE_LOOP)
function scanAndCache(data: Uint8Array, view: DataView, pos: number, end: number, depth: number): number {
  const b = base;
  const rem = end - pos;
  if (rem < 4) return 0;
  const first = view.getUint32(pos, true);
  const h = (Math.imul(first, 0x9e3779b1) >>> 25) & 127;
  let cand = head[h] - b;
  head[h] = pos + b;
  let best = 0;
  let left = (pos & WINDOW_MASK) * 2;
  let right = left + 1;
  const max = Math.min(32, data.length - pos);
  while (pos - cand <= WINDOW && cand >= 0 && depth-- > 0) {
    let len = 0;
    while (len + 4 <= max) {
      const diff = (len === 0 ? first : view.getUint32(pos + len, true)) ^ view.getUint32(cand + len, true);
      if (diff !== 0) {
        len += (31 - Math.clz32(diff & -diff)) >>> 3;
        break;
      }
      len += 4;
    }
    if (len + 4 > max) {
      len = extendMatch(data, pos, cand, len, max);
    }
    const usable = Math.min(len, rem);
    if (usable > best) {
      best = usable;
      if (cacheCount < matchCache.length) {
        matchCache[cacheCount++] = (usable << 16) | (pos - cand - 1);
      }
    }
    const slot = (cand & WINDOW_MASK) * 2;
    if (pos - cand === WINDOW) break;
    if (len >= 16 || len === max) {
      chain[left] = chain[slot];
      chain[right] = chain[slot + 1];
      return best;
    }
    if (data[cand + len] < data[pos + len]) {
      chain[left] = cand;
      left = slot + 1;
      cand = chain[left];
    } else {
      chain[right] = cand;
      right = slot;
      cand = chain[right];
    }
  }
  chain[left] = 0;
  chain[right] = 0;
  return best;
}

// Second caller of extendMatch inside a different loop
function sumGreedyMatches(data: Uint8Array): number {
  let total = 0;
  for (let i = 4; i < data.length - 4; i++) {
    const m = extendMatch(data, i, i - 4, 0, Math.min(16, data.length - i));
    total += m;
  }
  return total;
}

// Single-caller cyclic helper that can throw on a sentinel value
function checkedFold(arr: Uint32Array, limit: number): number {
  let sum = 0;
  let i = 0;
  while (i < limit && i < arr.length) {
    const v = arr[i];
    if (v === 0xdeadbeef) throw new Error("sentinel@" + i);
    sum = (sum + v) | 0;
    i++;
  }
  return sum;
}

const data = new Uint8Array(256);
for (let i = 0; i < data.length; i++) {
  data[i] = ((i * 7 + (i >> 3)) & 15) + 65;
}
const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

let bestSum = 0;
for (let round = 0; round < 3; round++) {
  cacheCount = 0;
  for (let pos = 0; pos < data.length; pos++) {
    if (cacheCount + 32 >= matchCache.length) break;
    bestSum += scanAndCache(data, view, pos, data.length, 8);
  }
  base += data.length + WINDOW;
}

const greedy = sumGreedyMatches(data);

let foldOk = 0;
let caughtMsg = "";
const probe = new Uint32Array([10, 20, 30, 0xdeadbeef, 50]);
for (let lim = 1; lim <= 5; lim++) {
  try {
    foldOk += checkedFold(probe, lim);
  } catch (e: any) {
    caughtMsg = e.message;
  }
}

let cacheChecksum = 0;
for (let i = 0; i < cacheCount; i++) {
  cacheChecksum = (cacheChecksum * 31 + matchCache[i]) | 0;
}
console.log("inline-loop", bestSum, cacheCount, cacheChecksum, greedy, base, foldOk, caughtMsg);
