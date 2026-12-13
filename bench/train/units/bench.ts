// convert-units + js-quantities: unit conversion over generated values — lookups by measure, best-unit selection,
// compound physical quantities with arithmetic, parsing of unit expressions, and formatted output.
import convertNs from "convert-units";
import QtyNs from "js-quantities";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const convert: any = (convertNs as any).default ?? convertNs, Qty: any = (QtyNs as any).default ?? QtyNs;
const pairs = [["m", "ft"], ["km", "mi"], ["kg", "lb"], ["l", "gal"], ["C", "F"], ["K", "R"], ["m2", "ac"], ["s", "h"], ["KB", "MB"], ["m/s", "km/h"], ["Pa", "psi"], ["J", "kWh"], ["W", "kW"], ["deg", "rad"], ["ml", "tsp"], ["Hz", "rpm"]], qs = ["m", "ft", "kg", "lbs", "s", "min", "N", "J", "W", "Pa", "psi", "mph", "km/h", "m/s^2", "kWh", "gal", "L", "tempC", "degF", "inch", "cm^2", "N*m", "kg*m/s^2", "Hz", "mA", "V", "ohm"];
let h = 277, acc = 0;
for (let i = 0; i < 6000; i++) {
  const [a, b] = pairs[i % pairs.length], v = rnd(100000) / 37; let s = "";
  try { const c = convert(v).from(a).to(b), back = convert(c).from(b).to(a), best = convert(v * (1 + i % 1000)).from(a).toBest({ exclude: i % 2 ? [] : [b] }), d = convert().describe(a); s += c.toPrecision(10) + "|" + back.toPrecision(8) + "|" + (best ? best.val.toPrecision(8) + best.unit + best.plural : "none") + "|" + d.measure + d.system + d.singular + "|" + convert().from(a).possibilities().length + "|" + (i % 500 == 0 ? convert().list(d.measure).length + ":" + convert().measures().length : ""); } catch (e: any) { s += "E" + e.message.slice(0, 40); }
  const u1 = qs[rnd(qs.length)], q1 = Qty(v, u1.replace("tempC", "m").replace("degF", "ft")), q2 = Qty((1 + rnd(900)) / 7 + " " + ["m", "s", "kg", "N", "ft", "min"][rnd(6)]); let r = ""; try { r = q1.mul(q2).toString() + "|" + q1.div(q2).toBase().toPrec(0.001).toString() + "|" + q1.kind() + "|" + q1.isCompatible(q2) + "|" + (q1.isCompatible(q2) ? q1.add(q2).format() + q1.compareTo(q2) + q1.to(q2).scalar.toPrecision(6) : q1.inverse().units()) + "|" + q1.toPrec("0.1 " + q1.units()).toString() + "|" + q1.isUnitless() + q1.isBase() + "|" + q1.format((sc: number, un: string) => sc.toFixed(2) + "~" + un); } catch (e: any) { r = "E" + e.message.slice(0, 60); }
  s += "#" + r + "#" + Qty("100 tempC").to("tempF").scalar.toFixed(3) + Qty(i % 300 + " degC").to("degF").toString() + (i % 200 == 0 ? Qty.getKinds().length + ":" + Qty.getUnits("mass").length + ":" + Qty.getAliases("m").length + ":" + Qty.swiftConverter("m/h", "ft/s")([1, 2, i]).map((x: number) => x.toFixed(5)).join(",") : "") + (Qty.parse(word() + " 5") === null);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
