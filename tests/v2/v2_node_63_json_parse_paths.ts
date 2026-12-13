// JSON.parse's fast paths (rt/tsn2_json.h, REPORT-v2str2 §3c): string runs 16 bytes / 8 units a step (an escape, quote or
// control character at every offset, one-byte and two-byte sources), and keys found as a transition of the object's class
// (tsn2_jp_seen_key: the same shapes line after line; a key that is a prefix of another, a key the source escapes, a key
// with a control character, duplicate keys, __proto__, index-like keys, more transitions than are looked at).
const out: string[] = [];
const p = (s: string): void => { out.push(s); };
const show = (src: string): void => {
  try { const v = JSON.parse(src); p(JSON.stringify(v) + " " + (v && typeof v === "object" ? Object.keys(v).join("|") : typeof v)); }
  catch (e) { p("error " + (e as Error).name); }
};
for (let r = 0; r < 3; r++) {
  show('{"type":"a","id":1,"text":"x"}');
  show('{"type":"b","id":2}');
  show('{"typ":"c"}');
  show('{"types":"d"}');
  show('{"type\\u0041":"e"}');
  show('{"ty\\"pe":"f"}');
  show('{"type":"g","type":"h"}');
  show('{"__proto__":{"x":1},"y":2}');
  show('{"1":"one","0":"zero","a":3}');
  show('{"a\\nb":1}');
  show('{"a\nb":1}');
  show('{"":1,"":2}');
  show('{"日本":1,"type":2}');
  show('{"zq":0,"a\\\\":1}');   // the key a\ (escaped in the source), the one transition after zq
  show('{"zq":0,"a\\":1}');     // raw: the backslash escapes the quote, so the string does not end there
  show('{"zq":0,"a\\":1,"b":"\\"}');
}
// one class with many transitions (more than the ones looked at)
for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) show('{"k' + i + '":' + i + ',"rest":"r"}');
// the same keys as a class made by code
const made = { alpha: 1, beta: 2 };
p(JSON.stringify(made));
show('{"alpha":10,"beta":20}');
show('{"alpha":10,"betamax":20}');
show('{"alph":10}');
// strings: an escape / quote / control character at every offset around the steps, one-byte and two-byte sources
const escs = ['\\"', "\\\\", "\\n", "\\t", "\\u0001", "\\/", "\\u00e9", "\\ud83d\\ude00", "\\ud800", "é", " "];
let h = 0, n = 0;
for (const base of ["abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGH", "日本語テキストabcdefghijklmnopqrstuvwxyz0123456789"]) {
  for (const e of escs) for (let at = 0; at < 40; at++) {
    const src = '{"s":"' + base.slice(0, at) + e + base.slice(at) + '","t":"' + base.slice(at) + '"}';
    const v = JSON.parse(src) as { s: string; t: string };
    const s = v.s + "|" + v.t; n += s.length;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  for (let at = 0; at < 40; at++) {   // a raw control character inside: an error at every offset
    try { JSON.parse('"' + base.slice(0, at) + "\u0001" + base.slice(at) + '"'); p("no error " + at); } catch (e) { n += 1; }
    try { JSON.parse('"' + base.slice(0, at)); p("no error (unterminated) " + at); } catch (e) { n += 2; }
  }
}
p("strings " + n + " " + h);
const long = '"' + "x".repeat(70000) + '\\n' + "日".repeat(30) + '"';
const lv = JSON.parse(long) as string;
p(lv.length + " " + lv.slice(69995, 70010));
show('[1,"a",{"b":[true,false,null]},-0,1e3,"\\u0000"]');
show('{"a":1,}');
show('{"a" 1}');
show("{'a':1}");
show('"abc');
show('{"a":"\\x"}');
console.log(out.join("\n"));
