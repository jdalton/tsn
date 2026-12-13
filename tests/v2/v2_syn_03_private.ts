export {};
class Account {
  #balance = 0;
  #log: string[] = [];
  static #count = 0;
  owner: string;
  constructor(owner: string) {
    this.owner = owner;
    Account.#count++;
  }
  deposit(n: number) { this.#balance += n; this.#record(`+${n}`); return this; }
  #record(s: string) { this.#log.push(s); }
  get #secret() { return this.#balance * 2; }
  set #secret(v: number) { this.#balance = v / 2; }
  doubled() { return this.#secret; }
  setDoubled(v: number) { this.#secret = v; }
  history() { return this.#log.join(","); }
  static count() { return Account.#count; }
  static isAccount(o: any) { return #balance in o; }
  get balance() { return this.#balance; }
  compare(other: Account) { return this.#balance - other.#balance; }
  bump() { return this.#balance++; }
}
const a = new Account("ann").deposit(5).deposit(7);
const b = new Account("bob");
console.log(a, a.balance, a.history(), a.doubled(), Account.count());
a.setDoubled(100);
console.log(a.balance, a.bump(), a.balance, a.compare(b), Account.isAccount(a), Account.isAccount({}));
class Derived extends Account {
  #extra = "x";
  constructor() { super("derived"); }
  extra() { return this.#extra + this.balance; }
}
const d = new Derived();
console.log(d, d.extra(), Account.isAccount(d), Account.count());
function makeCounter() {
  return class {
    #n = 0;
    next = () => ++this.#n;
  };
}
const C1 = makeCounter();
const C2 = makeCounter();
const c1 = new C1();
c1.next(); c1.next();
console.log(c1.next(), new C2().next());
