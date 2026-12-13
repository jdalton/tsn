const p = new URLSearchParams("x=1&y=2");
const r: Record<string, string> = Object.fromEntries(p);
console.log(JSON.stringify(r));
const u = new URL("http://h/a?b=1&c=2");
const q = Object.fromEntries(u.searchParams);
console.log(JSON.stringify(q), Object.keys(q).length);
const q2 = Object.fromEntries(p);
console.log(q2.x);
