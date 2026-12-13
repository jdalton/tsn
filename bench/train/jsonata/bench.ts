// jsonata: compile query / transformation expressions once and evaluate them over generated order documents: paths,
// predicates, aggregation, grouping, sorting, string / numeric functions, lambdas, object construction (results awaited).
import jsonata from "jsonata";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const exprs = ["Account.Order.Product.(Price * Quantity) ~> $sum()", "Account.Order[OrderID = $id].Product.`Product Name`", "$count(Account.Order.Product[Price > 50])", "Account.Order.Product{`Product Name`: $sum(Quantity)}", "Account.Order.Product^(>Price, SKU)[[0..2]].SKU",
  "$map(Account.Order, function($o) { {'id': $o.OrderID, 'total': $round($sum($o.Product.(Price * Quantity)), 2), 'n': $count($o.Product)} })", "$join($distinct(Account.Order.Product.Description.Colour) ~> $sort(), ', ')", "$uppercase($substring(Account.`Account Name`, 0, 5)) & '-' & $string($count(Account.Order))",
  "Account.Order.Product[$contains(`Product Name`, /a.*e/i)].$.{'sku': SKU, 'w': Description.Weight * 2.2}", "$reduce(Account.Order.Product.Quantity, function($a, $b) { $a > $b ? $a : $b })", "(  $p := Account.Order.Product; $avg := $average($p.Price); $p[Price > $avg].SKU ~> $count())", "Account.Order#$i.{'pos': $i, 'first': Product[0].SKU, 'big': $exists(Product[Quantity > 5])}",
  "$filter(Account.Order.Product, function($v, $i) { $i % 2 = 0 }).Price ~> $max()", "$replace(Account.`Account Name`, /[aeiou]/, '*') & $pad($string(Account.Order[0].Product[0].Quantity), -5, '0')", "$keys(Account.Order[0].Product[0].Description) ~> $sort() ~> $join('|')", "$formatNumber($sum(Account.Order.Product.Price), '#,##0.00') & ' ' & $formatBase(255, 16) & ' ' & $string($power(2, 10)) & $string($floor(-3.5))",
  "Account.Order.Product[Description.Colour in ['Purple', 'Orange']].(SKU & ':' & $string(Price))", "$each(Account.Order[0].Product[0], function($v, $k) { $k & '=' & $type($v) }) ~> $join(',')", "**.Weight ~> $sum()", "$split('a,b;c', /[,;]/) ~> $append(Account.Order.OrderID) ~> $reverse() ~> $join('/')",
  "$merge(Account.Order.Product.{SKU: Price}) ~> $spread() ~> $count()", "$sift(Account.Order[0].Product[0], function($v) { $type($v) = 'number' }) ~> $keys() ~> $count()", "Account.Order.Product.Price.($ > 100 ? 'high' : $ > 20 ? 'mid' : 'low') ~> $distinct() ~> $sort()", "$toMillis('2024-02-29T12:00:00.000Z') ~> $fromMillis('[Y0001]-[M01]-[D01] [H01]:[m01]')"];
const compiled = exprs.map(e => jsonata(e));
const colours = ["Purple", "Orange", "Black", "Green"];
function doc(i: number): any { const orders: any[] = []; const n = 1 + rnd(5); for (let o = 0; o < n; o++) { const ps: any[] = []; const m = 1 + rnd(6); for (let p = 0; p < m; p++) ps.push({ "Product Name": word() + " " + word(), ProductID: rnd(1e6), SKU: "sku" + rnd(1000), Description: { Colour: colours[rnd(4)], Width: rnd(400), Height: rnd(400), Depth: rnd(400), Weight: rnd(1000) / 100 }, Price: rnd(20000) / 100, Quantity: 1 + rnd(9) }); orders.push({ OrderID: "order" + (i * 10 + o), Product: ps }); } return { Account: { "Account Name": word() + " " + word(), Order: orders } }; }
async function main() {
  let h = 137, undef = 0, errs = 0;
  for (let i = 0; i < 700; i++) {
    const d = doc(i);
    for (let k = 0; k < compiled.length; k++) { const r = await compiled[k].evaluate(d, { id: "order" + (i * 10) }); if (r === undefined) undef++; else if ((i + k) % 3 == 0) h = hash(h, JSON.stringify(r)); }
    if (i % 50 == 0) { try { jsonata(["Account.Order[", "$sum(", "a b", "{'a': }", "$unknown(1)"][i / 50 % 5]); await jsonata("$unknownFn(1)").evaluate(d); } catch (e: any) { errs++; h = hash(h, String(e.code) + ":" + String(e.position)); } }
  }
  console.log("undefined", undef, "errors", errs, "hash", h);
}
main();
