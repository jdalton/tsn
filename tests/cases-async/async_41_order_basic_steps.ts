// Tests the most basic async execution order: the sync section, before/after await, the then callback, and the main flow continuing after the function returns.
interface QuoteJob {
  id: string;
  units: number;
  price: number;
}

let quoteSeq = 0;
const quoteTrail: string[] = [];

function quoteMark(text: string): void {
  quoteSeq++;
  quoteTrail.push(quoteSeq + " " + text);
  console.log("步骤 " + quoteSeq + " " + text);
}

function quoteWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A single quote: enter, suspend and wait, compute the amount after resuming.
async function quoteAmount(job: QuoteJob): Promise<number> {
  quoteMark("quote 进入 " + job.id);
  await quoteWait(0);
  const amount = job.units * job.price;
  quoteMark("quote 的 await 之后算出 " + amount);
  return amount;
}

async function runOrderBasics(): Promise<void> {
  quoteMark("同步段开始，登记订单");
  const jobs: QuoteJob[] = [
    { id: "J1", units: 2, price: 15 },
    { id: "J2", units: 3, price: 12 },
    { id: "J3", units: 1, price: 40 },
  ];
  let total = 0;
  quoteMark("同步段结束，准备逐单等待");

  for (const job of jobs) {
    const pending = quoteAmount(job);
    quoteMark("发起 " + job.id + " 报价后主流程继续");
    const tagged = pending.then((value) => {
      quoteMark("then 回调收到 " + job.id + " 金额 " + value);
      return value + 1;
    });
    const amount = await tagged;
    total += amount;
    quoteMark("主流程续体累计 " + job.id + " 后为 " + total);
  }

  quoteMark("所有订单处理完毕");
  console.log("订单数", jobs.length, "累计", total, "步骤总数", quoteSeq);
  console.log("平均单价", Math.floor(total / jobs.length));
  console.log("顺序", quoteTrail.join(">"));
}

runOrderBasics();
