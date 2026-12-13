// tsn-env: TZ=UTC
// A day before 1970 that is a Thursday (the remainder is -0): getDay / getUTCDay are 0, not -0
const d = new Date(-1000000000000);
console.log(d.getDay(), d.getUTCDay(), 1 / d.getDay(), 1 / d.getUTCDay(), `${d.getDay()}`);
console.log(new Date(-7 * 86400000 - 4 * 86400000).getUTCDay(), new Date(Date.UTC(1969, 11, 28)).getUTCDay());
