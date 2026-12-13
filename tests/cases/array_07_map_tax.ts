// Test map: map net prices to tax-inclusive and discounted prices, then aggregate the two generated arrays separately.
const net: number[] = [];
for (let i = 0; i < 18; i++) {
  net.push(200 + ((i * 47) % 900));
}

const withTax = net.map((v) => Math.round((v * 113) / 100));
const finalPrice = withTax.map((v, i) => (i % 4 === 0 && v >= 500 ? v - 80 : v));
const tags = net.map((v, i) => "p" + i + ":" + v);

let netSum = 0;
for (const v of net) netSum += v;
let taxSum = 0;
for (const v of withTax) taxSum += v;
let finalSum = 0;
let discounted = 0;
for (let i = 0; i < finalPrice.length; i++) {
  finalSum += finalPrice[i];
  if (finalPrice[i] < withTax[i]) discounted++;
}

const firstTag = tags[0];
const lastTag = tags[tags.length - 1];
const taxDelta = taxSum - netSum;
console.log("count", net.length, "net", netSum, "tax", taxSum, "final", finalSum);
console.log("taxDelta", taxDelta, "taxRate", taxDelta > 0);
console.log("discounted", discounted, "saved", taxSum - finalSum);
console.log("tag0", firstTag, "tagLast", lastTag, "tagCount", tags.length);
console.log("sameLength", withTax.length === net.length && finalPrice.length === tags.length);
