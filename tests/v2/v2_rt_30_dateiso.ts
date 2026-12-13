// Date.parse / new Date(string) (rt/tsn2_date.h): YYYY-MM-DD, YYYY-MM-DDTHH:MM:SSZ and YYYY-MM-DDTHH:MM:SS.sssZ are read
// without the tokenizer; every other form (and these with values out of range) takes the general parser. Compared with Node.
const forms = ["2021-02-31T00:00:00Z", "2021-02-30", "2021-13-01", "2021-07-01T24:00:00Z", "2021-07-01T24:00:01Z", "2021-07-01T12:00:00.5Z",
  "2021-07-01T12:00:00.1234Z", "2021-07-01T12:00Z", "2021-07-01T12:00:00+05:30", "2021-07-01T12:00:00+0530", "2021-07-01T12:00:60Z",
  "2021-07-01t12:00:00z", "2021-07-01 12:00:00Z", "+002021-07-01T00:00:00Z", "2021-07-01T12:00:00.Z", "2021-00-10", "2021-07-00",
  "2021-07-01T12:00:00.999Z", "0000-01-01T00:00:00Z", "9999-12-31T23:59:59.999Z", "1969-12-31T23:59:59Z", "2000-02-29", "2001-02-29",
  "2021-07-01T12:59:59Z", "2021-07-1", "2021/07/01", "2021-07-01T12:00:00.000Z", "2021-07-01T1a:00:00Z", "2O21-07-01", "2021-07-01T12:00:00X"];
for (const s of forms) console.log(s, Date.parse(s), new Date(s).getTime(), Date.parse(("x" + s).slice(1)));
let acc = 0;
for (let i = 0; i < 2000; i++) acc += new Date(`2021-07-${String(1 + (i % 28)).padStart(2, "0")}T12:00:00Z`).getTime() % 1000003;
console.log(acc);
