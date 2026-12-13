// mnemonist FibonacciHeap alone: push / pop of 60000 numbers. v2 is ~15x slower than Node here (docs/REPORT-v2train.md).
import { Heap, FibonacciHeap, LRUCache, Trie, TrieMap, BloomFilter, CircularBuffer, BitSet, MultiSet, DefaultMap, BiMap, BKTree, SparseSet, Stack, LinkedList } from "mnemonist";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 20, acc = 0;
const fib = new FibonacciHeap<number>();
for (let i = 0; i < 60000; i++) { fib.push(rnd(1000000)); if (i % 3 == 0) { acc += fib.pop()!; } }
console.log("acc", acc, "hash", h);
