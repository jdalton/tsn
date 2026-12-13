// Tests the ordering of try/catch/finally in async: throw, catch, finally, and await inside finally.
interface OrderAttempt {
  id: string;
  units: number;
  bad: boolean;
}

let failSeq = 0;
const failTrail: string[] = [];

function failMark(text: string): void {
  failSeq++;
  failTrail.push(failSeq + " " + text);
  console.log("步骤 " + failSeq + " " + text);
}

function failWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function processAttempt(order: OrderAttempt): Promise<number> {
  failMark("进入 try " + order.id);
  try {
    await failWait(0);
    failMark("try 内 await 之后 " + order.id);
    if (order.bad) {
      throw new Error("订单 " + order.id + " 校验失败");
    }
    const amount = order.units * 5;
    failMark("try 内正常算出 " + amount);
    return amount;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    failMark("catch 捕获：" + msg);
    return -1;
  } finally {
    failMark("finally 开始 " + order.id);
    await failWait(0);
    failMark("finally 的 await 之后 " + order.id);
  }
}

async function runFailureOrders(): Promise<void> {
  failMark("main 同步开始");
  const orders: OrderAttempt[] = [
    { id: "A1", units: 4, bad: false },
    { id: "A2", units: 2, bad: true },
    { id: "A3", units: 6, bad: false },
  ];
  let total = 0;
  let failed = 0;

  for (const order of orders) {
    const amount = await processAttempt(order);
    if (amount < 0) {
      failed++;
    } else {
      total += amount;
    }
    failMark("main 收到 " + order.id + " 结果 " + amount);
  }

  failMark("全部订单处理完毕");
  console.log("订单数", orders.length, "成功金额", total, "失败", failed);
  console.log("步骤总数", failSeq);
  console.log("顺序", failTrail.join(">"));
}

runFailureOrders();
