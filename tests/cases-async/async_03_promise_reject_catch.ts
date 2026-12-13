// Tests Promise.reject and catch recovery: the payment gateway deducts one by one; the failing one is caught with try/catch, then catch handles the fallback posting.
interface Payment {
  id: string;
  amount: number;
  gateway: string;
}

let chargedTotal = 0;
let chargedCount = 0;
let pendingCount = 0;

function charge(payment: Payment, attempt: number): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    setTimeout(() => {
      if (payment.amount > 900) {
        reject(new Error("单笔限额 " + payment.id));
        return;
      }
      resolve(payment.gateway + "-" + attempt + "-" + payment.id);
    }, 0);
  });
}

async function payOne(payment: Payment): Promise<void> {
  try {
    const receipt = await charge(payment, 1);
    chargedTotal += payment.amount;
    chargedCount++;
    console.log("扣款成功", payment.id, payment.amount, receipt);
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.log("首次失败", payment.id, reason);
    const fallback = await charge(payment, 2).catch((err: unknown) => {
      const text = err instanceof Error ? err.message : String(err);
      return "转人工挂账:" + text;
    });
    pendingCount++;
    console.log("降级处理", payment.id, fallback);
  }
}

async function mainPayments(): Promise<void> {
  const snap = await Promise.reject(new Error("对账文件缺失")).catch((err: unknown) => {
    return err instanceof Error ? "改用昨日快照:" + err.message : "改用昨日快照";
  });
  console.log("对账降级", snap);
  const payments: Payment[] = [
    { id: "P1", amount: 420, gateway: "银联" },
    { id: "P2", amount: 1280, gateway: "微信" },
    { id: "P3", amount: 860, gateway: "支付宝" },
    { id: "P4", amount: 2000, gateway: "银联" },
    { id: "P5", amount: 90, gateway: "微信" },
  ];
  for (const payment of payments) {
    await payOne(payment);
  }
  console.log("成功", chargedCount, "笔 金额", chargedTotal);
  console.log("挂账", pendingCount, "笔 占比", Math.floor((pendingCount * 100) / payments.length) + "%");
  console.log("总笔数", payments.length, "全部处理", chargedCount + pendingCount === payments.length);
}

mainPayments();
