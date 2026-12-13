// Tests deep optional chaining: an order's customer and address may be missing; safely read the city and group/aggregate.
interface Address {
  city?: string;
  zip?: string;
}

interface Customer {
  id: number;
  name: string;
  address?: Address;
}

interface Order {
  id: number;
  total: number;
  customer?: Customer;
}

interface CityTotal {
  city: string;
  total: number;
}

const orders: Order[] = [
  { id: 1, total: 120, customer: { id: 11, name: "ana", address: { city: "lisbon", zip: "1000" } } },
  { id: 2, total: 80, customer: { id: 12, name: "bo", address: { zip: "2000" } } },
  { id: 3, total: 45, customer: { id: 13, name: "cy" } },
  { id: 4, total: 200 },
  { id: 5, total: 60, customer: { id: 14, name: "di", address: { city: "lisbon" } } },
  { id: 6, total: 25, customer: { id: 15, name: "eli", address: { city: "oslo", zip: "0150" } } },
  { id: 7, total: 90, customer: { id: 16, name: "fin", address: { city: "oslo" } } },
];

function addCity(cityTotals: CityTotal[], city: string, amount: number): void {
  for (const row of cityTotals) {
    if (row.city === city) {
      row.total += amount;
      return;
    }
  }
  cityTotals.push({ city: city, total: amount });
}

let withCustomer = 0;
let withCity = 0;
let withZip = 0;
let total = 0;
let cityTotal = 0;
let labels = "";
const cityTotals: CityTotal[] = [];
for (const order of orders) {
  total += order.total;
  const customerName = order.customer?.name;
  const city = order.customer?.address?.city;
  const zip = order.customer?.address?.zip;
  if (customerName !== undefined) withCustomer++;
  if (city !== undefined) {
    withCity++;
    cityTotal += order.total;
    addCity(cityTotals, city, order.total);
  }
  if (zip !== undefined) withZip++;
  const label = order.id + ":" + (customerName ?? "guest") + "@" + (city ?? "unknown");
  labels = labels.length === 0 ? label : labels + "|" + label;
}
let cities = "";
for (const row of cityTotals) {
  const piece = row.city + "=" + row.total;
  cities = cities.length === 0 ? piece : cities + "," + piece;
}
console.log("orders", orders.length, "withCustomer", withCustomer, "withCity", withCity, "withZip", withZip);
console.log("total", total, "cityTotal", cityTotal, "share", cityTotal / total);
console.log("cities", cities);
console.log(labels);
