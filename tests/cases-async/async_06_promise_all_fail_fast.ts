// Tests Promise.all's fast failure: batch-import payment-receipt records, where one illegal amount rejects the whole, and count how many were posted before the abort.
interface ImportRow {
  line: number;
  account: string;
  amount: number;
}

let settledCount = 0;
let settledAmount = 0;

function importRow(row: ImportRow, delayMs: number): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (row.amount <= 0) {
        reject(new Error("金额非法 第" + row.line + "行 " + row.account));
        return;
      }
      settledCount++;
      settledAmount += row.amount;
      resolve(row.amount);
    }, delayMs);
  });
}

function drain(delayMs: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), delayMs);
  });
}

async function mainImport(): Promise<void> {
  const rows: ImportRow[] = [
    { line: 1, account: "6222", amount: 1200 },
    { line: 2, account: "6225", amount: -50 },
    { line: 3, account: "6228", amount: 800 },
    { line: 4, account: "6231", amount: 640 },
    { line: 5, account: "6234", amount: 300 },
  ];
  const tasks: Promise<number>[] = [];
  for (let i = 0; i < rows.length; i++) {
    tasks.push(importRow(rows[i], i));
  }
  try {
    const amounts = await Promise.all(tasks);
    let sum = 0;
    for (const amount of amounts) {
      sum += amount;
    }
    console.log("全部入账", amounts.length, "笔 合计", sum);
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.log("导入中止", reason);
    console.log("中止时已入账", settledCount, "笔 金额", settledAmount);
  }
  await drain(5);
  console.log("后续任务收尾后", settledCount, "笔 金额", settledAmount);
  console.log("总行数", rows.length, "未入账", rows.length - settledCount);
  console.log("结算覆盖", Math.floor((settledCount * 100) / rows.length) + "%");
}

mainImport();
