// Tests replace (string argument): clean spaces and illegal symbols out of a header, and count the replacements.
const headers: string[] = [
  "user name",
  "order id",
  "total amount",
  "created at",
  "user  name",
  "e-mail",
  "phone number",
  "zip code",
  "  leading",
  "a b c d",
];

const cleaned: string[] = [];
let changed = 0;
let residual = 0;
for (let i = 0; i < headers.length; i++) {
  const h = headers[i];
  let v = h.replace(" ", "_");
  v = v.replace(" ", "_");
  v = v.replace(" ", "_");
  v = v.replace("-", "_");
  if (v !== h) {
    changed++;
  }
  if (v.indexOf(" ") >= 0) {
    residual++;
  }
  if (v.length > 0) {
    cleaned.push(v);
  }
}
console.log("headers", headers.length, "changed", changed, "residualSpaces", residual);
console.log("cleaned", cleaned.join(","));
console.log("firstOnly", "a b c".replace(" ", "_"), "miss", "abc".replace("x", "y"));
console.log("emptySearch", "abc".replace("", "-"), "tail", "a-b-c".replace("-", "+"));
console.log("chain", "report final v2".replace(" ", "-").replace(" ", "-"));
const pair = "key=value".replace("=", ":");
console.log("pair", pair, pair.length);
