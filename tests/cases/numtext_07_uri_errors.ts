// URIError's kind, name, message, and the exception propagating up the call chain, with state intact after being caught.
function enc(s: string): string {
  return encodeURIComponent(s);
}
function dec(s: string): string {
  return decodeURIComponent(s);
}
function tryEnc(s: string): string {
  try {
    return enc(s);
  } finally {
    // finally also sees "an exception is being thrown": here it only records it, without changing the result
  }
}
function report(what: string, f: () => string): void {
  try {
    console.log(what + " ok " + f());
  } catch (e) {
    if (e instanceof URIError) {
      const u = e as URIError;
      console.log(what + " URIError name=" + u.name + " message=" + u.message + " 是 Error " + (e instanceof Error) + " 是 RangeError " + (e instanceof RangeError) + " 字符串 " + String(e));
    } else if (e instanceof Error) {
      console.log(what + " " + e.name + " " + e.message);
    } else {
      console.log(what + " 不是 Error");
    }
  }
}

report("enc 正常", () => tryEnc("a b"));
report("enc 孤立高位", () => tryEnc("\ud800"));
report("enc 孤立低位", () => tryEnc("x\udc00y"));
report("enc 嵌套", () => enc(dec("%ED%A0%80")));
report("dec 坏 %", () => dec("%"));
report("dec 坏续接", () => dec("%E4%41"));
report("dec 过长", () => dec("%C0%AF"));
report("dec 代理", () => dec("%ED%B0%80"));
report("dec 超范围", () => dec("%F4%90%80%80"));

// RangeError and URIError are different classes
try {
  (1).toString(1);
} catch (e) {
  if (e instanceof RangeError) console.log("RangeError 不是 URIError " + (e instanceof URIError) + " " + e.name);
}
try {
  decodeURIComponent("%zz");
} catch (e) {
  if (e instanceof URIError) console.log("URIError 不是 RangeError " + (e instanceof RangeError) + " " + (e instanceof SyntaxError));
}

// After catching, encoding/decoding continues and the results are correct
const raws: string[] = ["", "a", "中文", "😀", "!", "%", " "];
let joined = "";
for (const r of raws) {
  try {
    joined += encodeURIComponent(r) + ";";
  } catch (e) {
    joined += "错;";
  }
}
console.log("joined " + joined);

// Round-trip of long strings containing all printable ASCII characters
let all = "";
for (let c = 0x20; c < 0x7f; c++) all += String.fromCharCode(c);
const e = encodeURIComponent(all);
console.log("all len " + all.length + " enc len " + e.length + " 往返 " + (decodeURIComponent(e) === all) + " uri 往返 " + (decodeURI(encodeURI(all)) === all));
const long = "中文abc".repeat(50);
console.log("long " + long.length + " " + encodeURIComponent(long).length + " 往返 " + (decodeURIComponent(encodeURIComponent(long)) === long));
