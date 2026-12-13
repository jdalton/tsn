export {};
// Date fields and setters over the whole range of instants (the offsets of local time are remembered by span)
let h = 0;
const mix = (n: number) => { h = (Math.imul(h, 31) + (n !== n ? 7919 : n % 4294967296 | 0)) | 0; };
const fields = (d: Date) => [d.getFullYear(), d.getMonth(), d.getDate(), d.getDay(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds(), d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCDay(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds(), d.getTimezoneOffset()];
const at = (t: number) => {
  const d = new Date(t);
  for (const f of fields(d)) mix(f);
  mix(new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()).getTime());
  mix(new Date(t).setHours(25, -3)); mix(new Date(t).setMonth(14)); mix(new Date(t).setDate(0)); mix(new Date(t).setMinutes(90, 61, 1001)); mix(new Date(t).setUTCHours(-1)); mix(new Date(t).setFullYear(2024, 1, 29));
};
for (let y = 1880; y < 2110; y++) { for (let k = 0; k < 120; k++) at(Date.UTC(y, 0, 1) + k * 3.04 * 86400000 + k * 1234567 | 0 ? Math.floor(Date.UTC(y, 0, 1) + k * 3.04 * 86400000 + k * 1234567) : 0); console.log(y, h); }
// every half hour of years with changes of offset
for (const y of [1916, 1945, 1974, 1986, 1991, 2007, 2016, 2023, 2024]) { for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 1800000) at(t); console.log(y, h); }
for (const t of [8.64e15, -8.64e15, 8.64e15 - 1, 1 - 8.64e15, -62198755200000, -1, 0, 1, -86400000, -86400001, -262144000, -262144001, 951782400000]) { at(t); console.log(t, h, fields(new Date(t)).join()); }
console.log(fields(new Date(NaN)).join(), new Date(2020, NaN).getTime(), new Date(2020, 1e9).getTime(), new Date(1e7, 0).getTime(), new Date(-271821, 3, 20, 12).getTime(), new Date(275760, 8, 13, 1).getTime(), new Date(99, 0).getFullYear(), Date.UTC(2020, -13, 400, 1.9, -1.9));
console.log(new Date(2019.9, 5.9, 3.9, 4.9).getTime() === new Date(2019, 5, 3, 4).getTime(), new Date(2021, -1.5, -1.5).getTime() === new Date(2021, -1, -1).getTime(), new Date(8.64e15 + 0.5).getTime(), new Date(1.9).getTime(), new Date(-1.9).getTime(), Object.is(new Date(-0.5).getTime(), 0));
