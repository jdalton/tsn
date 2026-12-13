// Tests that new Promise's executor runs synchronously and then enters the microtask only after resolve.
interface CardPayment {
  id: string;
  units: number;
  unitPrice: number;
}

let paySeq = 0;
const payTrail: string[] = [];

function payMark(text: string): void {
  paySeq++;
  payTrail.push(paySeq + " " + text);
  console.log("步骤 " + paySeq + " " + text);
}

// The executor runs synchronously at new Promise; resolve is triggered by a timer.
function settlePayment(payment: CardPayment): Promise<number> {
  payMark("调用 settle " + payment.id + "，准备 new Promise");
  return new Promise<number>((resolve) => {
    payMark("executor 同步执行 " + payment.id);
    const gross = payment.units * payment.unitPrice;
    payMark("executor 算出毛额 " + gross + "，登记 timer");
    setTimeout(() => {
      payMark("timer 回调里 resolve " + payment.id);
      resolve(gross);
    }, 0);
    payMark("executor 结束 " + payment.id + "，此刻尚未 resolve");
  });
}

async function runSettlement(): Promise<void> {
  payMark("main 同步开始");
  const payments: CardPayment[] = [
    { id: "P1", units: 2, unitPrice: 25 },
    { id: "P2", units: 3, unitPrice: 10 },
  ];
  let total = 0;

  for (const payment of payments) {
    const pending = settlePayment(payment);
    payMark("new Promise 已返回 " + payment.id + "，注册 then");
    const tagged = pending.then((value) => {
      payMark("then 微任务收到 " + payment.id + " 金额 " + value);
      return value;
    });
    const amount = await tagged;
    total += amount;
    payMark("await 续体累计 " + total);
  }

  payMark("全部支付结算完毕");
  console.log("笔数", payments.length, "总额", total, "步骤总数", paySeq);
  console.log("顺序", payTrail.join(">"));
}

runSettlement();
