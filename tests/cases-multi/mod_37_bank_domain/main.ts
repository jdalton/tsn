// Tests the cross-file banking domain: account manages accounts, ledger records entries, transfer validates, and main runs a batch of transfers and the balance report.
import { Account, formatMoney } from "./account.ts";
import { Ledger } from "./ledger.ts";
import { transfer } from "./transfer.ts";

const alice = new Account("A001", "阿丽", 250000);
const bob = new Account("A002", "小博", 80000);
const carol = new Account("A003", "卡罗", 1200000);
const dave = new Account("A004", "大卫", 30000);
dave.freeze();

const accounts: Account[] = [alice, bob, carol, dave];
const ledger = new Ledger();

interface Request {
  from: Account;
  to: Account;
  amount: number;
  memo: string;
}

const requests: Request[] = [
  { from: alice, to: bob, amount: 50000, memo: "货款" },
  { from: bob, to: carol, amount: 120000, memo: "还款" },
  { from: alice, to: alice, amount: 10000, memo: "自转" },
  { from: alice, to: bob, amount: 50, memo: "小额" },
  { from: carol, to: dave, amount: 30000, memo: "给冻结账户" },
  { from: dave, to: alice, amount: 20000, memo: "冻结账户付款" },
  { from: alice, to: carol, amount: 600000, memo: "超限" },
  { from: bob, to: alice, amount: 30000, memo: "退款" },
];

console.log("=== 银行转账 ===");
console.log("-- 初始账户 --");
for (const account of accounts) {
  console.log(account.describe());
}

console.log("-- 转账处理 --");
for (const request of requests) {
  const outcome = transfer(request.from, request.to, request.amount, request.memo, ledger);
  const line =
    request.from.id +
    " -> " +
    request.to.id +
    " " +
    formatMoney(request.amount) +
    " (" +
    request.memo +
    ")";
  if (outcome.ok) {
    console.log("[成功 #" + outcome.seq + "] " + line);
  } else {
    console.log("[失败 #" + outcome.seq + "] " + line + " 原因 " + outcome.reason);
  }
}

console.log("-- 流水 --");
for (const entry of ledger.entries) {
  console.log(ledger.formatEntry(entry));
}

console.log("-- 余额报表 --");
let total = 0;
for (const account of accounts) {
  total += account.balanceCents;
  const net = ledger.netOf(account.id);
  console.log(account.describe() + " 流水净额 " + formatMoney(net));
}
console.log("----------");
console.log("成功 " + ledger.successCount() + " 失败 " + ledger.failedCount());
console.log("成功转账总额 " + formatMoney(ledger.volumeCents()));
console.log("全行余额合计 " + formatMoney(total));
