// Tests URLSearchParams decoding: + is a space, %XX is decoded as UTF-8, malformed % stays as-is, and invalid UTF-8 becomes the replacement character.
function decode(query: string): void {
  const p = new URLSearchParams(query);
  const parts: string[] = [];
  for (const [k, v] of p) parts.push("[" + k + "]=[" + v + "]");
  console.log(query, "->", parts.join(" "));
}

decode("a+b=c+d");
decode("a%20b=c%2Bd");
decode("k=%E4%B8%AD%E6%96%87");
decode("%E5%90%8D=%F0%9F%98%80");
decode("k=100%");
decode("k=%zz&j=%4");
decode("k=%41%42%43");
decode("k=%e4%b8%ad");
decode("k=%FF%FE");
decode("k=%E4%B8");
decode("k=%C0%AF");
decode("k=a%00b");
decode("a=1&&b=2&");
decode("&=&a");
decode("=only-value");
decode("a=b=c=d");
decode("a[]=1&a[]=2&o[k]=v");

// Decode then re-encode: the canonical spelling.
function normalize(query: string): string {
  return new URLSearchParams(query).toString();
}
console.log(normalize("q=hello%20world&x=%7e%7E"));
console.log(normalize("q=a+b%2bc"));
console.log(normalize("%6b%65%79=%76"));
console.log(normalize("k=caf%C3%A9"));

// Length counts in decoded characters.
const p = new URLSearchParams("msg=%E4%BD%A0%E5%A5%BD+world");
const msg = p.get("msg") ?? "";
console.log(msg, msg.length);
