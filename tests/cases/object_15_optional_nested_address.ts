// Tests optional nested objects: when the customer address is entirely missing, use the default city and group/tally.
interface Address {
  city: string;
  zip: string;
}

interface Customer {
  id: number;
  name: string;
  address?: Address;
  note?: string;
}

const customers: Customer[] = [
  { id: 1, name: "ann", address: { city: "berlin", zip: "10115" } },
  { id: 2, name: "ben" },
  { id: 3, name: "cara", address: { city: "tokyo", zip: "100-0001" }, note: "priority" },
  { id: 4, name: "dan", note: "callback" },
  { id: 5, name: "eve", address: { city: "berlin", zip: "10117" } },
];

function city(c: Customer): string {
  if (c.address !== undefined) return c.address.city;
  return "unknown";
}

function zip(c: Customer): string {
  if (c.address !== undefined) return c.address.zip;
  return "-";
}

function hasNote(c: Customer): boolean {
  return c.note !== undefined;
}

const cityNames: string[] = [];
const cityTotals: number[] = [];
for (const c of customers) {
  const name = city(c);
  let seen = -1;
  for (let i = 0; i < cityNames.length; i++) {
    if (cityNames[i] === name) seen = i;
  }
  if (seen < 0) {
    cityNames.push(name);
    cityTotals.push(1);
  } else {
    cityTotals[seen] = cityTotals[seen] + 1;
  }
  console.log("customer " + c.id + " " + c.name + " city " + name + " zip " + zip(c) + " note " + hasNote(c));
}
for (let i = 0; i < cityNames.length; i++) {
  console.log("city " + cityNames[i] + " count " + cityTotals[i]);
}
let noted = 0;
for (const c of customers) if (hasNote(c)) noted++;
console.log("customers " + customers.length + " noted " + noted + " cities " + cityNames.length);
