// Test an object returned by a function: the account module's deposit/withdrawal closures share the balance, transactions and rejection count.
interface Account {
  deposit: (amount: number) => number;
  withdraw: (amount: number) => boolean;
  balance: () => number;
  history: () => string;
  rejected: () => number;
}

function makeAccount(owner: string, opening: number): Account {
  let balance = opening;
  let deposits = 0;
  let withdrawals = 0;
  let rejectedCount = 0;
  const log: string[] = [];
  return {
    deposit: (amount: number): number => {
      balance += amount;
      deposits++;
      log.push("D" + String(amount));
      return balance;
    },
    withdraw: (amount: number): boolean => {
      if (amount > balance) {
        rejectedCount++;
        log.push("R" + String(amount));
        return false;
      }
      balance -= amount;
      withdrawals++;
      log.push("W" + String(amount));
      return true;
    },
    balance: (): number => balance,
    history: (): string => owner + ":" + log.join("|"),
    rejected: (): number => rejectedCount,
  };
}

const acct = makeAccount("ops", 500);
const other = makeAccount("dev", 100);
let rejected = 0;
let attempts = 0;
for (let i = 1; i <= 12; i++) {
  acct.deposit(i * 7);
  attempts++;
  if (acct.withdraw(i * 13)) {
    attempts++;
  } else {
    rejected++;
  }
  if (i % 2 === 0) {
    other.deposit(i * 3);
    if (!other.withdraw(i * 50)) rejected++;
  }
}
const report = acct.history();
const balance = acct.balance();
console.log("balance", balance, "attempts", attempts, "rejected", rejected);
console.log("acctRejected", acct.rejected(), "otherBalance", other.balance());
console.log("lastEntry", report.slice(report.lastIndexOf("|") + 1));
console.log("historyLen", report.length, "positive", balance > 0);
