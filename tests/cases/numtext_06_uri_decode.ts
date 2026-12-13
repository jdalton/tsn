// decodeURIComponent / decodeURI: bad %xx, bad UTF-8 sequences throw URIError "URI malformed";
// decodeURI does not decode those in reservedSet (reserved characters), decodeURIComponent decodes everything; + is not a space.
const ok: string[] = [
  "%E4%B8%AD", "%f0%9f%98%80", "%F0%9F%98%80", "a%20b", "%41", "%7e", "%25", "100%25",
  "%e4%b8%ad%e6%96%87", "%01", "%00", "%7F", "%C2%80", "%E0%A0%80", "%F0%90%80%80", "%EF%BF%BF",
];
for (const s of ok) {
  const d = decodeURIComponent(s);
  console.log("[" + s + "] => len " + d.length + " codes " + Array.from(d).map((c) => c.charCodeAt(0).toString(16)).join(",") + " uri " + (decodeURI(s) === d ? "同" : "不同:" + decodeURI(s)));
}

// Reserved characters: whether the %XX form is kept or decoded
const reservedEnc: string[] = ["%3B", "%2F", "%3F", "%3A", "%40", "%26", "%3D", "%2B", "%24", "%2C", "%23", "%20", "%41", "%7E", "%2f", "%23"];
for (const s of reservedEnc) console.log("reserved [" + s + "] comp=" + decodeURIComponent(s) + " uri=" + decodeURI(s));

// Mixed-case %xx all decode
console.log("mixed " + decodeURIComponent("%e4%B8%ad") + " " + decodeURIComponent("%E4%b8%AD") + " " + decodeURI("%4a%4A"));

// Does not touch ordinary characters and + (plus is not a space)
const plain: string[] = ["abc", "a+b", "a b", "中文", "😀x", "%2541", "%25", "%2525"];
for (const s of plain) console.log("plain [" + s + "] comp=" + decodeURIComponent(s) + " uri=" + decodeURI(s));

// A lone surrogate already in the input: not %xx, passed through as-is (per the spec), neither thrown nor changed
const lonesome: string[] = ["\ud800", "a\ud800b", "\udc00\udc00"];
for (const s of lonesome) {
  console.log("lone 输入长度 " + s.length + " comp " + decodeURIComponent(s).length + " uri " + decodeURI(s).length + " 原样 " + (decodeURIComponent(s) === s));
}
console.log("lone 加 %41 " + decodeURIComponent("\ud800%41").length + " " + decodeURI("%41\ud800").length);

// Bad input: throws URIError
const bad: string[] = ["%", "%z", "%4", "%zz", "%%41", "%E4%B8", "%E4", "%C0%80", "%C1%BF", "%E0%80%80", "%ED%A0%80", "%ED%BF%BF", "%F5%80%80%80", "%F4%90%80%80", "%FF", "%80", "%9F", "%E4%B8%ZZ", "a%"];
for (const s of bad) {
  try {
    console.log("不该到这里 [" + s + "] => " + decodeURIComponent(s));
  } catch (e) {
    if (e instanceof URIError) console.log("bad [" + s + "] URIError | " + e.message);
    else if (e instanceof Error) console.log("bad [" + s + "] " + e.name);
  }
}
for (const s of ["%z", "%%,", "%ED%A0%80"]) {
  try {
    console.log("不该到这里 [" + s + "] => " + decodeURI(s));
  } catch (e) {
    if (e instanceof URIError) console.log("bad uri [" + s + "] " + e.message);
  }
}

// After catching, still usable
let n = 0;
for (const s of ["%41", "%zz", "%42", "%E4%B8"]) {
  try {
    n += decodeURIComponent(s).length;
  } catch (e) {
    n += 100;
  }
}
console.log("n " + n);
