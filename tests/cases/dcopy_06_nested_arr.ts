// docs/REPORT-dcopy.md: number[][] read from an any value: writes into the inner arrays and the outer one reach the original.
const box: any = { rows: [[1], [2, 3]] };
const rows = box.rows as number[][];
rows[0].push(5);
rows.push([7]);
for (const r of rows) r.push(0);
rows[1][0] = 42;
console.log(JSON.stringify(box.rows), rows.length, rows[1][0]);
