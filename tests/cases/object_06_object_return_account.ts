// Tests objects as return values: a factory function creates an account and returns a derived view object.
interface Account {
  id: number;
  owner: string;
  balance: number;
  currency: string;
}

interface AccountView {
  id: number;
  label: string;
  balanceText: string;
  negative: boolean;
}

function makeAccount(id: number, owner: string, balance: number, currency: string): Account {
  return { id: id, owner: owner, balance: balance, currency: currency };
}

function adjust(acc: Account, delta: number): Account {
  return { id: acc.id, owner: acc.owner, balance: acc.balance + delta, currency: acc.currency };
}

function toView(acc: Account): AccountView {
  return {
    id: acc.id,
    label: acc.owner + "#" + acc.id,
    balanceText: acc.currency + " " + acc.balance,
    negative: acc.balance < 0,
  };
}

const base = makeAccount(7, "ann", 120, "USD");
const afterBonus = adjust(base, 35);
const afterFee = adjust(afterBonus, -180);
const accounts: Account[] = [base, afterBonus, afterFee];
let total = 0;
let negatives = 0;
for (const acc of accounts) {
  const view = toView(acc);
  total += acc.balance;
  if (view.negative) negatives++;
  console.log("view " + view.id + " " + view.label + " " + view.balanceText + " neg " + view.negative);
}
console.log("total " + total + " negatives " + negatives + " baseStill " + base.balance);
