// Index keys off the fast paths (docs/REPORT-v2slow.md §2): holes and indices past the end of an array, a[a.length] = v,
// numbers as keys of plain objects, and the prototypes answering an index key once one of them has one.
export {};
function show(...a: unknown[]) { console.log(a.map(x => typeof x == "object" && x !== null ? JSON.stringify(x) : String(x)).join(" ")); }

// holes and past the end
const A: any[] = new Array(8);
let u = 0; for (let i = 0; i < 12; i++) if (A[i] === undefined) u++;
show("holes", u, A.length, 3 in A, A[2.5], A[-1], A[4294967295], A[4294967294]);
A[3] = "x"; show(A[3], A[4], 3 in A, 4 in A);
const s = "abc"; let t = ""; for (let i = 0; i < 6; i++) t += s[i] === undefined ? "." : s[i]; show(t, (s as any)[-1], (s as any)[1.5]);

// append by index, sparse stores, frozen arrays
function repeat(v: unknown, n: number) { const r: unknown[] = []; for (let i = 0; i < n; i++) r[i] = v; return r; }
show(repeat(7, 5), repeat("a", 3), repeat(1.5, 2), repeat(null, 2));
const m: any[] = []; for (let i = 0; i < 5; i++) m[i] = i % 2 ? i : "s" + i; show(m, m.length);
const sp: any[] = [1]; sp[4] = 5; show(sp, sp.length, 2 in sp, Object.keys(sp)); sp[sp.length] = 6; show(sp);
const dn: number[] = []; for (let i = 0; i < 4; i++) dn[i] = i + 0.5; dn[dn.length] = 9; show(dn);
const fz: any[] = Object.freeze([1, 2]) as any; try { fz[2] = 3; show("no throw"); } catch (e) { show((e as Error).constructor.name, (e as Error).message); }
const ne: any[] = Object.preventExtensions([1, 2]) as any; try { ne[2] = 3; show("no throw"); } catch (e) { show((e as Error).constructor.name, (e as Error).message); } ne[1] = 5; show(ne);
const k: any = 2; const bk: any[] = [0, 1]; bk[k] = "two"; bk[k + 1] = "three"; show(bk);

// numbers as keys of plain objects (a big number's digits, a sparse table)
class Big { t = 0; s = 0; [i: number]: number; }
function fromInt(n: number) { const b = new Big(); while (n > 0) { b[b.t++] = n & 0xff; n = Math.floor(n / 256); } return b; }
function sum(b: Big) { let r = 0; for (let i = b.t - 1; i >= 0; i--) r = r * 256 + b[i]; return r; }
const bs = [fromInt(1), fromInt(65535), fromInt(123456789), fromInt(2 ** 40 + 17)];
show(bs.map(sum), bs.map(b => b.t), Object.keys(bs[2]), bs[2][7], 7 in bs[2], 1 in bs[2]);
const tab: Record<number, string> = {}; for (let i = 0; i < 3000; i += 7) tab[i] = "v" + i;
let hit = 0, miss = 0; for (let i = 0; i < 3000; i++) if (tab[i] !== undefined) hit++; else miss++;
show(hit, miss, tab[1022], tab[1029], tab[2051], tab[5], Object.keys(tab).length, Object.keys(tab).slice(0, 4));
tab[5] = "five"; tab[1029] = "again"; show(tab[5], tab[1029], Object.keys(tab).slice(0, 3)); delete tab[5]; show(tab[5], 5 in tab);
const o: any = { a: 1 }; o[0] = "zero"; o[10] = "ten"; o[1.5] = "frac"; o[-1] = "neg"; o[4294967295] = "big"; o[1e21] = "huge";
show(Object.keys(o), o[0], o["0"], o[10], o["1.5"], o[-1], o["4294967295"], o[1e21], o[1]);
const acc: any = {}; let got = 0; Object.defineProperty(acc, 3, { get() { got++; return "g" + got; }, set(v) { got += v; }, enumerable: true, configurable: true });
show(acc[3], acc[3], got); acc[3] = 10; show(got, acc[2]);
const ro: any = {}; Object.defineProperty(ro, 1, { value: "fixed" }); try { ro[1] = 2; show("no throw"); } catch (e) { show((e as Error).constructor.name); } show(ro[1]);
const fo: any = Object.freeze({ 0: "a" }); try { fo[1] = 2; show("no throw"); } catch (e) { show((e as Error).constructor.name); } show(fo[0], fo[1]);
const f: any = function () {}; f[2] = "on a function"; show(f[2], f[3]);
const mp: any = new Map(); mp[1] = "own"; show(mp[1], mp[0]);

// a prototype in between with an index key; then Object.prototype and Array.prototype themselves
const proto: any = { 1: "from proto" }; const child: any = Object.create(proto); child[0] = "own";
show(child[0], child[1], child[2]); proto[2] = "later"; show(child[2]);
class Sub extends Array<any> {} const sub = new Sub(3); show(sub[1], sub.length); (Sub.prototype as any)[1] = "sub proto"; show(sub[1], sub[2], [, 1][0]);
const holes: any[] = [, , 3]; const plain: any = {}; const past: any[] = [1];
show(holes[0], plain[0], past[5], "abc"[7 as any]);
(Object.prototype as any)[0] = "obj proto"; show(holes[0], plain[0], past[5], past[0], ("abc" as any)[7], child[0]);
delete (Object.prototype as any)[0]; show(holes[0], plain[0], past[5]);
(Array.prototype as any)[5] = "arr proto"; show(holes[1], past[5], plain[5], new Array(9)[5], new Array(9)[6]);
delete (Array.prototype as any)[5]; show(holes[1], past[5]);
(String.prototype as any)[7] = "str proto"; show(("abc" as any)[7], ("abc" as any)[8]); delete (String.prototype as any)[7]; show(("abc" as any)[7]);
const ap: any = Object.create([10, 20]); show(ap[1], ap[2], ap.length); const withArr: any[] = []; Object.setPrototypeOf(withArr, [1, 2, 3]); show(withArr[1], withArr.length);
const px: any[] = []; Object.setPrototypeOf(px, new Proxy({}, { get(_t, key) { return "px:" + String(key); } })); show(px[4]);
const setter: any[] = []; let seen = ""; Object.defineProperty(Object.prototype, "2", { get() { return "acc"; }, set(v) { seen += v; }, configurable: true });
show(setter[2], plain[2]); delete (Object.prototype as any)[2]; show(setter[2], seen);
// index keys of a dictionary-mode object (one that had a key deleted)
const dm: any = {}; for (let i = 0; i < 40; i++) dm[i * 3] = i; delete dm[6]; delete dm[9];
let ds = 0; for (let i = 0; i < 130; i++) { const x = dm[i]; if (x !== undefined) ds += x; } dm[6] = 100; dm[200] = 7;
show(ds, dm[6], dm[9], dm[200], dm[201], Object.keys(dm).length, Object.keys(dm).slice(0, 5));
