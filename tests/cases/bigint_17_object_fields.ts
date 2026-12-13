// bigint as object fields and class fields.
interface Account {
  id: bigint;
  balance: bigint;
  name: string;
}
const acc: Account = { id: 2n ** 64n + 1n, balance: 100n, name: "a" };
acc.balance += 50n;
acc.balance *= 10n ** 20n;
console.log(acc.id, acc.balance, acc.name);
const point = { x: 3n, y: 4n };
console.log(point.x * point.x + point.y * point.y);
class Counter {
  total: bigint = 0n;
  private step: bigint;
  constructor(step: bigint) {
    this.step = step;
  }
  tick(): bigint {
    this.total += this.step;
    return this.total;
  }
  get doubled(): bigint {
    return this.total * 2n;
  }
}
const c = new Counter(2n ** 62n);
console.log(c.tick(), c.tick(), c.tick(), c.doubled);
c.total++;
c.total <<= 3n;
console.log(c.total);
const accounts: Account[] = [];
for (let i = 1n; i <= 3n; i++) accounts.push({ id: i, balance: i ** 30n, name: `acc${i}` });
for (const a of accounts) console.log(`${a.name}: ${a.id} -> ${a.balance}`);
console.log(accounts.map((a) => a.balance).reduce((x, y) => x + y, 0n));
function transfer(from: Account, to: Account, amount: bigint): boolean {
  if (from.balance < amount) return false;
  from.balance -= amount;
  to.balance += amount;
  return true;
}
console.log(transfer(accounts[2], accounts[0], 10n ** 14n), transfer(accounts[0], accounts[1], 10n ** 30n));
console.log(accounts[0].balance, accounts[1].balance, accounts[2].balance);
