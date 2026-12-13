// Tests indexOf: parse a query string by the positions of & and =, total the values, and count the segments missing an equals sign.
interface Pair {
  key: string;
  value: string;
}

function parseQuery(query: string): Pair[] {
  const pairs: Pair[] = [];
  let start = 0;
  while (start <= query.length) {
    let end = query.indexOf("&", start);
    if (end < 0) {
      end = query.length;
    }
    const seg = query.substring(start, end);
    const eq = seg.indexOf("=");
    if (eq > 0) {
      pairs.push({ key: seg.substring(0, eq), value: seg.substring(eq + 1) });
    }
    if (end === query.length) {
      break;
    }
    start = end + 1;
  }
  return pairs;
}

const queries: string[] = [
  "page=3&size=20&sort=asc",
  "id=1001&qty=4&price=25",
  "mode=fast&retry=2&empty=&flag",
  "a=7&b=13&c=21&d=34",
  "token=abc&token=def",
  "plainflag",
];

let sum = 0;
let numeric = 0;
let malformed = 0;
const keys: string[] = [];
for (let i = 0; i < queries.length; i++) {
  const pairs = parseQuery(queries[i]);
  for (let j = 0; j < pairs.length; j++) {
    const p = pairs[j];
    keys.push(p.key);
    const n = Number(p.value);
    if (!Number.isNaN(n) && p.value !== "") {
      sum += n;
      numeric++;
    }
  }
  if (queries[i].indexOf("=") < 0) {
    malformed++;
  }
}
console.log("queries", queries.length, "pairs", keys.length, "numeric", numeric, "sum", sum);
console.log("keys", keys.join(","));
console.log("first", queries[0].indexOf("&"), "last", queries[0].lastIndexOf("&"));
console.log("missing", queries[0].indexOf("zzz"), "at0", queries[0].indexOf("page") === 0);
console.log("malformed", malformed, "emptyQuery", parseQuery("").length);
