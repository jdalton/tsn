// Fuzz bug 1 audit: runtime conversions of unchecked doubles to integers (array / string / match indices, number printing, timer delays)
// must not be undefined behaviour for NaN, infinities and huge values (clang in the GC build exploits it).
const xs: number[] = [10, 20, 30];
const bad: number[] = [NaN, Infinity, -Infinity, 1e21, -1e21, 9.3e18, 2 ** 64, -0.5, 1.5, 2];
for (const i of bad) {
  console.log(i, xs[i], "abc".charAt(i), "abc".charCodeAt(i), "abc"[i], [...xs].at(i));
}
const ys: (number | undefined)[] = [1, undefined, 3];
for (const i of bad) { ys[i] ??= 7; }
console.log(JSON.stringify(ys), ys.length);
console.log(String(1e21), String(-1e300), String(2 ** 63), (1e21).toString(), `${-9.3e18}`, 123456789012345680000);
const m = /(a)(b)?/.exec("ab");
if (m) for (const i of bad) console.log(m[i]);
setTimeout(() => console.log("timer inf"), Infinity);
setTimeout(() => console.log("timer nan"), NaN);
setTimeout(() => console.log("timer huge"), 1e300);
