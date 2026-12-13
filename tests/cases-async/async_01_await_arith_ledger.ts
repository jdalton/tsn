// Tests serial await in an async function: post a day's account transactions one by one asynchronously, accumulating the balance and settling fees.
interface LedgerEntry {
  seq: number;
  channel: "in" | "out";
  amount: number;
  memo: string;
}

const openingBalance = 12000;
let feeTotal = 0;

function postOne(balance: number, entry: LedgerEntry): Promise<number> {
  return new Promise<number>((resolve) => {
    const signed = entry.channel === "in" ? entry.amount : -entry.amount;
    setTimeout(() => resolve(balance + signed), 0);
  });
}

function serviceFee(entry: LedgerEntry): number {
  if (entry.channel === "out" && entry.amount >= 500) {
    return Math.floor(entry.amount / 100);
  }
  return 0;
}

async function runLedger(entries: LedgerEntry[], start: number): Promise<number> {
  let balance = start;
  for (const entry of entries) {
    balance = await postOne(balance, entry);
    const fee = serviceFee(entry);
    if (fee > 0) {
      const feeEntry: LedgerEntry = {
        seq: entry.seq,
        channel: "out",
        amount: fee,
        memo: entry.memo + "手续费",
      };
      balance = await postOne(balance, feeEntry);
      feeTotal += fee;
      console.log("流水", entry.seq, "手续费", fee, "余额", balance);
    }
    console.log("流水", entry.seq, entry.memo, "余额", balance);
  }
  return balance;
}

const entries: LedgerEntry[] = [
  { seq: 1, channel: "in", amount: 3200, memo: "货款回款" },
  { seq: 2, channel: "out", amount: 780, memo: "供应商付款" },
  { seq: 3, channel: "out", amount: 260, memo: "快递费" },
  { seq: 4, channel: "in", amount: 1450, memo: "零售收入" },
  { seq: 5, channel: "out", amount: 900, memo: "设备维修" },
  { seq: 6, channel: "in", amount: 600, memo: "退款返还" },
];

async function mainLedger(): Promise<void> {
  let inflow = 0;
  let outflow = 0;
  for (const entry of entries) {
    if (entry.channel === "in") {
      inflow += entry.amount;
    } else {
      outflow += entry.amount;
    }
  }
  console.log("期初", openingBalance, "流水", entries.length, "笔");
  const balance = await runLedger(entries, openingBalance);
  console.log("收入", inflow, "支出", outflow, "手续费", feeTotal);
  console.log("期末", balance, "净变动", balance - openingBalance);
  console.log("对账", openingBalance + inflow - outflow - feeTotal === balance);
}

mainLedger();
