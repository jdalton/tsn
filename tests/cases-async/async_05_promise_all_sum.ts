// Tests concurrent fetching with Promise.all: pull five branches' daily revenue simultaneously, then aggregate the total, average and top branch.
interface Branch {
  code: string;
  city: string;
  base: number;
}

let loaded = 0;

function fetchSales(branch: Branch, delayMs: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      const sales = branch.base * 3 + (branch.base % 7);
      loaded++;
      resolve(sales);
    }, delayMs);
  });
}

async function mainBranchReport(): Promise<void> {
  const branches: Branch[] = [
    { code: "S1", city: "杭州", base: 1200 },
    { code: "S2", city: "南京", base: 980 },
    { code: "S3", city: "苏州", base: 1550 },
    { code: "S4", city: "合肥", base: 730 },
    { code: "S5", city: "上海", base: 2100 },
  ];
  const tasks: Promise<number>[] = [];
  for (let i = 0; i < branches.length; i++) {
    tasks.push(fetchSales(branches[i], i));
  }
  const results = await Promise.all(tasks);
  let total = 0;
  let bestCode = "";
  let bestSales = -1;
  for (let i = 0; i < results.length; i++) {
    const branch = branches[i];
    const sales = results[i];
    total += sales;
    if (sales > bestSales) {
      bestSales = sales;
      bestCode = branch.code;
    }
    console.log("分店", branch.code, branch.city, "营业额", sales);
  }
  console.log("并发完成", loaded, "家 合计", total);
  console.log("均值", Math.floor(total / results.length), "最高", bestCode, bestSales);
  console.log("门店数", branches.length, "最高占比", Math.floor((bestSales * 100) / total) + "%");
}

mainBranchReport();
