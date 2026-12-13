// Test object references as Map keys: distinct objects with the same fields are different keys; only the same reference hits.
interface User {
  id: number;
  name: string;
}

const aliceA: User = { id: 1, name: "alice" };
const aliceB: User = { id: 1, name: "alice" };
const bob: User = { id: 2, name: "bob" };
const carol: User = { id: 3, name: "carol" };

const spend = new Map<User, number>();
spend.set(aliceA, 30);
spend.set(aliceB, 12);
spend.set(bob, 45);
spend.set(carol, 7);

console.log("size " + spend.size);
console.log("aliceA " + spend.get(aliceA) + " aliceB " + spend.get(aliceB));
console.log("fresh " + spend.get({ id: 1, name: "alice" }));
console.log("has aliceB " + spend.has(aliceB) + " has fresh " + spend.has({ id: 1, name: "alice" }));

const users: User[] = [aliceA, bob, carol];
for (const user of users) {
  const prev = spend.get(user);
  spend.set(user, (prev ?? 0) + 100);
}

const rows: string[] = [];
let total = 0;
for (const [user, amount] of spend) {
  rows.push(user.name + "#" + user.id + "=" + amount);
  total += amount;
}
console.log("rows " + rows.join(","));
console.log("total " + total);

spend.delete(aliceB);
console.log("delete aliceB " + spend.size + " hasA " + spend.has(aliceA) + " hasB " + spend.has(aliceB));

const sameFieldCount = spend.size;
console.log("remaining " + sameFieldCount + " aliceA " + spend.get(aliceA) + " aliceB " + spend.get(aliceB));
