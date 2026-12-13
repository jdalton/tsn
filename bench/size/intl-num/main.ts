// Intl.NumberFormat (size reference: decimal formatting data only).
const f = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const p = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1 });
for (const x of [0, 1234.5678, -0.001, 1e21, 98765432.1]) console.log(f.format(x), p.format(x / 100));
