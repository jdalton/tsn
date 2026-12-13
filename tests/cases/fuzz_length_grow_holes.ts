// Fuzz bug 5 (seeds 10996, 10115): arr.length = n growth leaves holes. Operations that see a hole as undefined (spread, for-of, join,
// JSON, index reads, find, includes) work; hole-skipping operations (map, filter, ...) work once the holes are filled
// (an unfilled hole there stops explicitly: holes have no representation). Number.isNaN(undefined) is false.
const a: number[] = [0, 0].slice(0);
a.length = 3;
const spread = [...a];
console.log(JSON.stringify(a), a.join("-"), a[2], a.includes(0), a.findIndex((x) => x === undefined));
console.log(JSON.stringify(spread.filter((x) => !Number.isNaN(x))), spread.length);
for (const x of a) console.log(x);
const b: number[] = [];
b.length = 4;
for (let i = 0; i < b.length; i++) b[i] = i * i;
console.log(JSON.stringify(b.map((x) => x + 1)), b.filter((x) => x > 0).length, b.indexOf(9), JSON.stringify(b.slice(1)));
const c: (string | undefined)[] = ["x"];
c.length = 3;
c[1] = "y"; c[2] = "z";
console.log(c.map((s) => s?.toUpperCase()).join(), JSON.stringify([...c].reverse()));
c.length = 1;
console.log(c.length, JSON.stringify(c.concat(["w"])));
const f: number[] = [1];
f.length = 2;
f[1] = 2;
console.log(JSON.stringify(f.flatMap((x) => [x, x])), JSON.stringify([[1], [2]].flat()));
