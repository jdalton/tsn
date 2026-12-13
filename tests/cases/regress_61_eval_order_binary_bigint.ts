// Evaluation order (added after merging w-fix4 and master): typed-array element reads/writes and methods, DataView, bigint operations and compound assignment.
// These are paths added later on master; the receiver, index, right-hand side, and each argument must be evaluated left to right, and x += f() uses the x from before the call.
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function num(tag: string, n: number): number { log.push(tag); return n; }
function big(tag: string, n: bigint): bigint { log.push(tag); return n; }
const ta = new Uint8Array(8);
function getTa(tag: string): Uint8Array { log.push(tag); return ta; }
// 1. Typed-array elements.
getTa("a")[num("b", 1)] = num("c", 200);
flush("store " + ta[1]);
getTa("a")[num("b", 2)] += num("c", 7);
flush("store+= " + ta[2]);
const r1 = getTa("a")[num("b", 1)] + getTa("c")[num("d", 2)];
flush("read " + r1);
getTa("a")[num("b", 3)]++;
flush("inc " + ta[3]);
let i = 0;
function nextI(): number { i += 1; return i; }
ta[i] = nextI();
ta[nextI()] = i * 10;
console.log(Array.from(ta).join(","), i);
// 2. Methods.
ta.fill(num("a", 9), num("b", 4), num("c", 6));
flush("fill " + Array.from(ta).join(","));
const sub = getTa("a").subarray(num("b", 1), num("c", 3));
flush("subarray " + sub.length);
const sl = getTa("a").slice(num("b", 4), num("c", 6));
flush("slice " + Array.from(sl).join(","));
ta.set([num("a", 1), num("b", 2)], num("c", 6));
flush("set " + Array.from(ta).join(","));
const made = new Uint8Array([num("a", 1), num("b", 2), num("c", 3)]);
flush("new " + made.length);
const idx = getTa("a").indexOf(num("b", 9), num("c", 0));
flush("indexOf " + idx);
// 3. DataView
const buf = new ArrayBuffer(16);
const dv = new DataView(buf);
function getDv(tag: string): DataView { log.push(tag); return dv; }
getDv("a").setInt32(num("b", 0), num("c", 123456), true);
flush("setInt32");
getDv("a").setFloat64(num("b", 8), num("c", 1.5));
flush("setFloat64");
const g = getDv("a").getInt32(num("b", 0), true) + getDv("c").getFloat64(num("d", 8));
flush("get " + g);
const made2 = new Uint8Array(buf, num("a", 4), num("b", 4));
flush("new view " + made2.length);
// 4. bigint
const b1 = big("a", 10n) + big("b", 20n);
flush("big+ " + b1);
const b2 = big("a", 7n) * big("b", 6n) - big("c", 2n);
flush("big*- " + b2);
const b3 = big("a", 2n) ** big("b", 10n);
flush("big** " + b3);
const b4 = big("a", 5n) < big("b", 6n);
flush("big< " + b4);
const b5 = big("a", 5n) === big("b", 5n);
flush("big=== " + b5);
let acc = 1n;
function bumpAcc(): bigint { acc += 100n; return 1n; }
acc += bumpAcc();
console.log("acc", acc.toString());
acc = acc * bumpAcc() + acc;
console.log("acc", acc.toString());
const b6 = BigInt.asUintN(num("a", 8), big("b", 257n));
flush("asUintN " + b6);
const b7 = big("a", 255n).toString(num("b", 16));
flush("toString " + b7);
const b8 = `${big("a", 1n)}-${big("b", 2n)}`;
flush(b8);
const bs = [big("a", 3n), big("b", 4n)];
bs[num("c", 0)] = big("d", 9n);
flush("big store " + bs.join(","));
// 5. Buffer / TextEncoder
const enc = new TextEncoder();
const bytes = enc.encode("ab" + num("a", 1) + num("b", 2));
flush("encode " + bytes.length);
