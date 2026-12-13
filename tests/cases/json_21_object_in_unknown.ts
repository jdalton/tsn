// Testing putting a fixed-shape object into unknown / any: it is still the same object (changes are visible from both sides), fields can be read by name, arrays by index, and taking it back yields the original.
interface Account { id: number; owner: string; balance: number; history: number[]; limits: { daily: number; monthly: number }; closed?: boolean }

const acct: Account = { id: 7, owner: "kim", balance: 100, history: [10, 20], limits: { daily: 50, monthly: 500 } };
const boxed: unknown = acct;
const loose: any = boxed;

console.log(loose.id, loose.owner, loose.balance, loose.history.length, loose.history[1], loose.limits.daily, loose.closed === undefined, loose.nothing === undefined);
console.log(typeof boxed, Array.isArray(boxed), boxed === null, typeof loose.owner, typeof loose.history, Array.isArray(loose.history), typeof loose.limits);

acct.balance -= 30;
acct.history.push(30);
acct.limits.daily = 5;
console.log(loose.balance, loose.history.length, loose.history[2], loose.limits.daily);

const same = boxed as Account;
same.owner = "lee";
same.closed = true;
console.log(acct.owner, acct.closed, same === acct, loose.owner, loose.closed);

console.log(JSON.stringify(boxed));
console.log(JSON.stringify(loose.limits), JSON.stringify(loose.history), JSON.stringify({ inner: boxed }));

const list: unknown[] = [acct, acct.limits, acct.history, 1];
const first = list[0] as Account;
console.log(first === acct, first.id, (list[2] as number[]).length, list[0] === list[0], list[0] === boxed);

function ownerOf(v: unknown): string {
  const a: any = v;
  return typeof a.owner === "string" ? a.owner : "?";
}
function total(v: unknown): number {
  const a: any = v;
  let t = 0;
  for (let i = 0; i < a.history.length; i++) t += a.history[i];
  return t + a.balance;
}
console.log(ownerOf(acct), ownerOf({ owner: "lit" }), ownerOf({ other: 1 }), total(acct), total({ history: [1, 2], balance: 3 }));

const registry: Record<string, unknown> = {};
registry["acct"] = acct;
registry["limits"] = acct.limits;
const fromReg = registry["acct"] as Account;
fromReg.balance = 1;
console.log(acct.balance, (registry["limits"] as { daily: number; monthly: number }).monthly, JSON.stringify(registry));

interface Small { a: number; b: string }
const small: Small = { a: 1, b: "x" };
const smallBox: unknown = small;
const smallAny: any = smallBox;
console.log(smallAny.a, smallAny.b, (smallBox as Small).a + 1, JSON.stringify(smallBox), JSON.stringify([smallBox, small]));

const rec: Record<string, number> = { one: 1, two: 2 };
const recAny: any = rec;
rec["three"] = 3;
console.log(recAny.one, recAny["two"], recAny.three, recAny.four === undefined, JSON.stringify(recAny));
const nums: number[] = [5, 6, 7];
const numsAny: any = nums;
nums.push(8);
console.log(numsAny.length, numsAny[0], numsAny[3], numsAny[9] === undefined, JSON.stringify(numsAny), String(numsAny));
