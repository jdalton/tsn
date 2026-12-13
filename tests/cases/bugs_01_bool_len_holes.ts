// docs/bugs.md (w-libperf): holes made by growing a boolean[] through .length read false in tsn, undefined in Node.
const b: boolean[] = []; b.push(true, false); b.length = 5; console.log(b.length, b[4], b[4] === undefined, String(b[3]));
const c = [true, false, true, true, false, true, false, true, true, false]; c.length = 12; console.log(c[11], typeof c[10]);
const d: boolean[] = [true]; console.log(d[3], d[3] === undefined);
console.log(c.join("-"));
let t = 0; for (let i = 0; i < c.length; i++) if (!c[i]) t++; console.log(t);
console.log(`${c[10]}`, c[10] ?? false);
c[11] = true; console.log(c[11], c.join(","));
