// vcf + wink-sentiment + immutable-json-patch + json8: vCard parsing and serialising (3.0 / 4.0, jCard), AFINN-based
// sentiment scoring of generated sentences, immutable JSON Patch application with inverse patches, and JSON Pointer /
// Patch / equality / cloning helpers.
import vCardNs from "vcf";
import sentimentNs from "wink-sentiment";
import { immutableJSONPatch, revertJSONPatch, parseJSONPointer, compileJSONPointer, getIn, setIn, deleteIn } from "immutable-json-patch";
import json8Ns from "json8";
import pointerNs from "json8-pointer";
import patchNs from "json8-patch";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const vCard: any = typeof vCardNs == "function" ? vCardNs : (vCardNs as any).default, sentiment: any = typeof sentimentNs == "function" ? sentimentNs : (sentimentNs as any).default, oo: any = (json8Ns as any).equal ? json8Ns : (json8Ns as any).default, ptr: any = (pointerNs as any).find ? pointerNs : (pointerNs as any).default, jp: any = (patchNs as any).apply ? patchNs : (patchNs as any).default;
const moods = ["love", "hate", "great", "terrible", "not good", "awesome", "boring", "happy", "sad", "wonderful", "awful", "okay", ":)", "bad", "excellent", "worst", "best", "fine", "never again", "😀"];
let h = 307, acc = 0;
for (let i = 0; i < 5200; i++) {
  const fnm = word(), ln = word(), text = "BEGIN:VCARD\r\nVERSION:" + (i % 2 ? "4.0" : "3.0") + "\r\nN:" + ln + ";" + fnm + ";;Dr.;\r\nFN:Dr. " + fnm + " " + ln + "\r\nORG:" + word() + " Inc.;" + word() + "\r\nTEL;TYPE=work,voice;VALUE=uri:tel:+1-555-" + (1000 + rnd(9000)) + "\r\nTEL;TYPE=home:+49 " + rnd(1e6) + "\r\nEMAIL;TYPE=INTERNET;PREF=1:" + fnm + "@" + ln + ".example\r\nADR;TYPE=work;LABEL=\"" + rnd(99) + " " + word() + " St\\n" + word() + "\":;;" + rnd(99) + " " + word() + " St;" + word() + ";CA;9" + (1000 + rnd(9000)) + ";USA\r\nNOTE:" + word() + "\\, " + word() + "\\n second line that is long enough to be folded onto another line by the serialiser " + word() + "\r\nBDAY:19" + (50 + rnd(49)) + "0" + (1 + rnd(9)) + "1" + rnd(10) + "\r\nX-CUSTOM;X-PARAM=" + word() + ":" + rnd(999) + "\r\nEND:VCARD\r\n";
  const card = new vCard().parse(text); card.set("role", word(), { type: "x" }); card.add("tel", "+1 " + rnd(1e7), { type: ["cell"] }); const tels = card.get("tel"), out = card.toString(i % 2 ? "4.0" : "3.0"), j = card.toJSON(), back = vCard.fromJSON(j);
  let s = card.get("fn").valueOf() + ":" + card.get("n").valueOf() + ":" + (Array.isArray(tels) ? tels.length + tels[0].type : 1) + ":" + card.get("email").valueOf() + ":" + out.length + ":" + j[1].length + ":" + back.toString("4.0").length + ":" + card.version + ":" + hash(0, out);
  const sen = Array.from({ length: 6 + rnd(10) }, () => rnd(3) ? word() : moods[rnd(moods.length)]).join(" ") + (i % 5 ? "." : "!!!"), r = sentiment(sen); s += "|" + r.score + ":" + r.normalizedScore.toFixed(4) + ":" + r.tokenizedPhrase.length + ":" + r.tokenizedPhrase.filter((t: any) => t.score !== undefined).length;
  const doc = { users: [{ name: fnm, tags: [word(), word()] }, { name: ln, tags: [] }], meta: { count: i, nested: { "a/b": 1, "~t": word() } } }, ops: any[] = [{ op: "replace", path: "/users/0/name", value: word() }, { op: "add", path: "/users/1/tags/-", value: word() }, { op: "remove", path: "/meta/nested/a~1b" }, { op: "move", from: "/users/0/tags/0", path: "/meta/first" }, { op: "copy", from: "/meta/count", path: "/meta/copy" }, { op: "test", path: "/meta/copy", value: i }, { op: "add", path: "/users/1", value: { name: "new", tags: [i] } }];
  const next: any = immutableJSONPatch(doc, ops), inv = revertJSONPatch(doc, ops), undo = immutableJSONPatch(next, inv), viaJ8 = jp.apply(oo.clone(doc), ops).doc; s += "|" + JSON.stringify(next).length + ":" + (JSON.stringify(undo) === JSON.stringify(doc)) + ":" + oo.equal(viaJ8, next) + ":" + (next.users[0].tags === doc.users[0].tags) + ":" + inv.length + ":" + compileJSONPointer(parseJSONPointer("/meta/nested/~0t")) + ":" + getIn(next, ["meta", "nested", "~t"]) + ":" + JSON.stringify(deleteIn(setIn(doc, ["meta", "x"], 1), ["users", "0"])).length + ":" + ptr.find(doc, "/users/0/tags/1") + ":" + ptr.encode(["a/b", "c~d", "e"]) + ":" + Object.keys(ptr.index(doc)).length + ":" + oo.type(next.users) + oo.is(i, "number") + ":" + oo.serialize(new Map([["k", new Set([1, i])]])) + ":" + JSON.stringify(jp.diff(doc, next)).length;
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
