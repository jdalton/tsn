const d = new Date(Date.UTC(2020, 0, 2, 3, 4, 5));
console.log(d);

console.log(String(d).length > 10, `${d.toISOString()}`);
console.log(new Date(2020, 5, 15).getMonth(), new Date("2020-06-15").getUTCDate());
const start = Date.now(); let n = 0; while (Date.now() - start < 5) n++; console.log(n > 0);
