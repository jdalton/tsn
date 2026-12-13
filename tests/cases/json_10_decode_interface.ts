// Testing using the parse result as an interface type: JSON.parse(...) as T, typed variables, passing to functions with interface parameters, nested objects and arrays.
interface Address { city: string; zip: string }
interface Order { id: number; total: number; items: string[] }
interface Customer { name: string; age: number; vip: boolean; address: Address; orders: Order[]; scores: number[] }

const text = '{"name":"Ada","age":36,"vip":true,"address":{"city":"London","zip":"N1"},"orders":[{"id":1,"total":20.5,"items":["pen","ink"]},{"id":2,"total":99,"items":[]}],"scores":[3,1,2]}';

function orderTotal(c: Customer): number {
  let t = 0;
  for (const o of c.orders) t += o.total;
  return t;
}

function summary(c: Customer): string {
  return c.name + " (" + c.age + ") " + c.address.city + "/" + c.address.zip + " orders=" + c.orders.length + (c.vip ? " vip" : "");
}

const c1 = JSON.parse(text) as Customer;
console.log(summary(c1), orderTotal(c1));
console.log(c1.orders[0].items.join("+"), c1.orders[1].items.length, c1.scores.length);

const c2: Customer = JSON.parse(text);
c2.age += 1;
c2.scores.sort((a, b) => a - b);
c2.orders.push({ id: 3, total: 0.5, items: ["gift"] });
c2.address.city = c2.address.city.toUpperCase();
console.log(summary(c2), orderTotal(c2), c2.scores.join(","));
console.log(summary(c1), orderTotal(c1), c1.scores.join(","));

console.log(orderTotal(JSON.parse(text)), summary(JSON.parse(text) as Customer).length);

const addr: Address = JSON.parse('{"city":"Paris","zip":"75001"}');
const moved: Customer = { name: c1.name, age: c1.age, vip: false, address: addr, orders: [], scores: [] };
console.log(summary(moved), JSON.stringify(moved));

const many = JSON.parse('[{"city":"A","zip":"1"},{"city":"B","zip":"2"},{"city":"C","zip":"3"}]') as Address[];
console.log(many.length, many.map((a) => a.city + a.zip).join(" "));
const zips: string[] = [];
for (const a of many) zips.push(a.zip);
console.log(zips.join(""));

const orders: Order[] = JSON.parse('[{"id":7,"total":1,"items":["x"]}]');
orders[0].total *= 10;
console.log(orders[0].id, orders[0].total, orders[0].items[0]);
console.log(JSON.stringify(c2));
