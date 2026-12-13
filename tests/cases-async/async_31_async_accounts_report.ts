// Tests transfer validation after awaiting balance reads per account: read serially, check balances, apply the transfer and output a summary report.
interface Account {
  id: string;
  balance: number;
}

interface Transfer {
  from: string;
  to: string;
  amount: number;
}

function readBalance(account: Account, delay: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(account.balance), delay);
  });
}

function findAccount(accounts: Account[], id: string): Account | undefined {
  for (const account of accounts) {
    if (account.id === id) return account;
  }
  return undefined;
}

async function loadBalances(accounts: Account[]): Promise<number[]> {
  const balances: number[] = [];
  for (let i = 0; i < accounts.length; i++) {
    const value = await readBalance(accounts[i], i % 5);
    balances.push(value);
    console.log("读取账户", accounts[i].id, "余额", value);
  }
  return balances;
}

async function applyTransfers(accounts: Account[], transfers: Transfer[]): Promise<number> {
  let accepted = 0;
  for (const transfer of transfers) {
    const from = findAccount(accounts, transfer.from);
    const to = findAccount(accounts, transfer.to);
    if (from === undefined || to === undefined) {
      console.log("转账", transfer.from, "->", transfer.to, "失败: 账户不存在");
      continue;
    }
    if (from.balance < transfer.amount) {
      console.log("转账", from.id, "->", to.id, "失败: 余额不足", from.balance, "<", transfer.amount);
      continue;
    }
    from.balance -= transfer.amount;
    to.balance += transfer.amount;
    accepted++;
    console.log("转账", from.id, "->", to.id, "金额", transfer.amount, "成功");
  }
  return accepted;
}

async function mainAccountsReport(): Promise<void> {
  const accounts: Account[] = [
    { id: "A100", balance: 1200 },
    { id: "A200", balance: 450 },
    { id: "A300", balance: 800 },
    { id: "A400", balance: 90 },
  ];
  const transfers: Transfer[] = [
    { from: "A100", to: "A200", amount: 300 },
    { from: "A400", to: "A300", amount: 100 },
    { from: "A200", to: "A300", amount: 250 },
    { from: "A100", to: "A999", amount: 10 },
    { from: "A300", to: "A400", amount: 500 },
  ];
  const balances = await loadBalances(accounts);
  let before = 0;
  for (const value of balances) {
    before += value;
  }
  const accepted = await applyTransfers(accounts, transfers);
  const rows: string[] = [];
  let after = 0;
  let maxBalance = -1;
  for (const account of accounts) {
    after += account.balance;
    if (account.balance > maxBalance) maxBalance = account.balance;
    rows.push(account.id + "=" + account.balance);
  }
  const rejected = transfers.length - accepted;
  console.log("账户余额", rows.join(","));
  console.log("转账通过", accepted, "拒绝", rejected);
  console.log("总资金", before, "->", after, "守恒", before === after);
  console.log("报表行数", rows.length, "最大余额", maxBalance);
}

mainAccountsReport();
