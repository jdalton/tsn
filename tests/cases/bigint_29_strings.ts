// Various paths to becoming a string: none has the n suffix.
const a = 2n ** 64n;
const b = -7n;
console.log("" + a, a + "", "x" + b + "y", `${a}|${b}|${a * b}`);
console.log(String(a), String(b), a.toString(), b.toString(), String(a).length);
console.log(`${0n}` === "0", `${-0n}`, String(10n ** 21n), String(-(10n ** 21n)));
let out = "";
for (let i = 0n; i < 5n; i++) out += `${i * 10n ** 18n},`;
console.log(out);
const parts: string[] = [];
for (const v of [1n, 2n ** 70n, -3n]) parts.push(v.toString(16));
console.log(parts.join("/"));
const label = (v: bigint): string => (v < 0n ? "-" : "+") + (v < 0n ? -v : v);
console.log(label(a), label(b), label(0n));
console.log("len:" + (10n ** 100n).toString().length, (10n ** 100n).toString().slice(0, 3), (123n).toString().padStart(6, "0"));
console.log(a, String(a), [a, b].join(";"));
console.log(a.toString() + "n", `${a}n`);
console.log(a.toString() === "18446744073709551616", b.toString() === "-7", `${a}` == "18446744073709551616");
