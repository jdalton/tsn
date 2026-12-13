// Test throwing numeric error codes: parse the port config, classify and tally by error code and give failed items a fallback port.
interface PortConfig {
  id: number;
  raw: string;
}

const configs: PortConfig[] = [];
for (let i = 0; i < 20; i++) {
  let raw = String(7000 + i * 3);
  if (i % 6 === 0) raw = "abc";
  else if (i % 7 === 0) raw = "0";
  else if (i === 11) raw = "10001";
  configs.push({ id: i, raw: raw });
}

function parsePort(raw: string): number {
  if (raw.length === 0) throw 400;
  let n = 0;
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code < 48 || code > 57) throw 400;
    n = n * 10 + (code - 48);
  }
  if (n === 0) throw 404;
  if (n > 9000) throw 409;
  return n;
}

let ok = 0;
let badFormat = 0;
let missing = 0;
let outOfRange = 0;
let other = 0;
let otherText = "";
let openTotal = 0;
let fallbackTotal = 0;
let lastCode = 0;

for (const cfg of configs) {
  try {
    openTotal += parsePort(cfg.raw);
    ok++;
  } catch (e) {
    if (typeof e === "number") {
      lastCode = e;
      if (e === 400) badFormat++;
      else if (e === 404) missing++;
      else if (e === 409) outOfRange++;
      else other++;
    } else {
      other++;
      otherText = String(e);
    }
    fallbackTotal += 8080;
  }
}

console.log("configs", configs.length, "ok", ok, "openTotal", openTotal);
console.log("400", badFormat, "404", missing, "409", outOfRange, "other", other);
console.log("fallbackTotal", fallbackTotal, "lastCode", lastCode);
console.log("otherText", otherText, "allHandled", ok + badFormat + missing + outOfRange + other === configs.length);
