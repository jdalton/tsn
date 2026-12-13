const lf = {
  y(date: Date, token: string): string { return token + date.getUTCFullYear(); },
  M(date: Date, token: string): string { return token + (date.getUTCMonth() + 1); },
  k: 3,
};
const fmts: { [t: string]: (d: Date, t: string) => string } = {
  y: function (d, t) { return "<" + lf.y(d, t) + ">"; },
  M: (d, t) => lf.M(d, t),
};
const d = new Date(Date.UTC(2021, 4, 2));
console.log(lf.y(d, "yy"), lf.M(d, "M"), lf.k);
for (const t of ["y", "M"]) console.log(fmts[t](d, t + t));
const f = lf.M;
console.log(f(d, "x"));
