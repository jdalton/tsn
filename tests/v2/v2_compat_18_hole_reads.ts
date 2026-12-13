// Reading a hole (new Array(n) before it is filled, an index past the end) gives undefined unless a prototype has an
// index key; the answer follows changes of the prototypes (mnemonist's FibonacciHeap reads holes on every pop).
export {};
function count(a: any[]): number { let n = 0; for (let i = 0; i < a.length + 2; i++) if (a[i]) n++; return n; }
const A: any[] = new Array(50);
A[3] = "x"; A[40] = 1;
console.log(count(A), A[7], A[60], 7 in A);
let t = 0;
for (let r = 0; r < 2000; r++) { const B = new Array(100); B[r % 100] = r; t += count(B); }
console.log(t);
(Array.prototype as any)[7] = "from proto";
console.log(count(A), A[7], A[60], 7 in A, [][7], new Array(9)[7]);
delete (Array.prototype as any)[7];
console.log(count(A), A[7], [,,][1]);
(Object.prototype as any)[5] = "obj proto";
console.log(count(A), A[5], new Array(9)[5], "abc"[5]);
delete (Object.prototype as any)[5];
console.log(count(A), A[5], "abc"[5]);
const P: any[] = []; P[2] = "own proto";
const C: any[] = new Array(4); Object.setPrototypeOf(C, P);
console.log(C[2], C[1], count(C), new Array(4)[2]);
class Sub extends Array<any> {}
const S = new Sub(6);
console.log(S[2], S.length, count(S));
(Sub.prototype as any)[2] = "sub proto";
console.log(S[2], count(S), new Array(4)[2]);
const junk: any[] = []; for (let i = 0; i < 200000; i++) junk.push({ i });
console.log(count(A), junk.length, new Array(3)[1]);
const L: any = Object.create([10, 20, 30]);
console.log(L.length, L[1], L[5], 1 in L, Object.keys(L).length);
const OldList: any = function () {};
OldList.prototype = [];
const ol = new OldList();
console.log(ol.length, ol[0], typeof ol.push, ol instanceof Array, Array.isArray(ol));
