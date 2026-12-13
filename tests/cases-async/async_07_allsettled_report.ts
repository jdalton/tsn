// Tests Promise.allSettled: query five suppliers in parallel, count successes and failures separately, and sum the valid quoted amounts.
interface Quote {
  supplier: string;
  price: number;
  delayMs: number;
  available: boolean;
}

function fetchQuote(quote: Quote): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (!quote.available) {
        reject(new Error(quote.supplier + " 缺货"));
        return;
      }
      resolve(quote.price);
    }, quote.delayMs);
  });
}

async function mainQuotes(): Promise<void> {
  const quotes: Quote[] = [
    { supplier: "甲厂", price: 4800, delayMs: 0, available: true },
    { supplier: "乙厂", price: 4520, delayMs: 1, available: false },
    { supplier: "丙厂", price: 4980, delayMs: 2, available: true },
    { supplier: "丁厂", price: 4650, delayMs: 3, available: true },
    { supplier: "戊厂", price: 5100, delayMs: 4, available: false },
  ];
  const tasks: Promise<number>[] = [];
  for (const quote of quotes) {
    tasks.push(fetchQuote(quote));
  }
  const results = await Promise.allSettled(tasks);
  let okCount = 0;
  let failCount = 0;
  let okTotal = 0;
  let bestSupplier = "";
  let bestPrice = -1;
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const supplier = quotes[i].supplier;
    if (result.status === "fulfilled") {
      const price = result.value;
      okCount++;
      okTotal += price;
      if (bestPrice < 0 || price < bestPrice) {
        bestPrice = price;
        bestSupplier = supplier;
      }
      console.log("报价", supplier, "成功", price);
    } else {
      failCount++;
      const reason = result.reason instanceof Error ? result.reason.message : "未知";
      console.log("报价", supplier, "失败", reason);
    }
  }
  console.log("成功", okCount, "失败", failCount, "合计", results.length);
  console.log("有效报价总额", okTotal, "均价", Math.floor(okTotal / okCount));
  console.log("最低", bestSupplier, bestPrice, "覆盖率", Math.floor((okCount * 100) / results.length) + "%");
}

mainQuotes();
