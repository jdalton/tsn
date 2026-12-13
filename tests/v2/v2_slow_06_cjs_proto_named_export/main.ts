// A CommonJS package whose exports are named like Object.prototype's methods (qrcode's `exports.toString`): the ES module
// snapshot of each export, which nothing imports here, is Top as an Object.prototype key; the function it holds must not
// escape for that (qrcode's whole module graph did, with its BitMatrix instances). Values as Node's.
// @ts-ignore
import Q from "qrlike";
const q: any = Q;
const out: string[] = [];
for (let i = 0; i < 6; i++) out.push(q.toString("text" + "x".repeat(i), i % 2 ? { prefix: "p" } : undefined));
const made = q.create(5, 3);
out.push(String(made.modules.get(1, 2)), String(made.modules.size), String(made.version));
out.push(String(q.valueOf()), q.hasOwnProperty("a"), typeof q.toString, String(Object.keys(q).length));
console.log(out.join(" | "));
