// date-fns parseISO / parseJSON: a group that did not participate in the match (undefined) is passed to a string parameter (the function checks presence itself), converting numbers with unary +
function unit(value: string): number {
  return value ? parseInt(value) : 1;
}
function both(value: string, fallback: string): string {
  return (value || fallback) + "/" + (value === undefined ? "u" : value.length);
}
const re = /^(\d{4})-?(\d{2})?-?(\d{2})?(?:T(\d{2}))?$/;
for (const s of ["2020-02-29", "2020", "2020-02T07", "nope"]) {
  const m = s.match(re);
  if (!m) {
    console.log(s, "no match");
    continue;
  }
  console.log(s, unit(m[1]), unit(m[2]), unit(m[3]), both(m[4], "-"), +m[1], +m[3] || 0, +m[4] - (+m[2] || 0), isNaN(+m[4]));
}
