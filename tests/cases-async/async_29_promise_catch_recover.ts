// Tests continuing the .then chain after .catch recovery, mixed with finally: shows the recovered value passing down and finally not changing the chain's value.
interface PaymentResult {
  id: string;
  amount: number;
  note: string;
}

function sleep29(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function parseAmount(text: string): number {
  if (text.length === 0) {
    throw new Error("金额为空");
  }
  let value = 0;
  for (let i = 0; i < text.length; i++) {
    const digit = text.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) {
      throw new Error("金额含非数字 " + text);
    }
    value = value * 10 + digit;
  }
  return value;
}

function limitCheck(amount: number): number {
  if (amount > 500) {
    throw new Error("单笔超限 " + amount);
  }
  return amount;
}

function charge(id: string, amount: number): Promise<PaymentResult> {
  return new Promise<PaymentResult>((resolve) => {
    setTimeout(() => {
      resolve({ id, amount, note: id + "-" + amount });
    }, 1);
  });
}

const stages: string[] = [];

Promise.resolve("900")
  .then((text) => {
    stages.push("解析");
    console.log("阶段1 解析输入", text);
    return parseAmount(text);
  })
  .then((amount) => {
    stages.push("限额");
    console.log("阶段2 限额检查", amount);
    return limitCheck(amount);
  })
  .catch((error: unknown) => {
    const msg = error instanceof Error ? error.message : String(error);
    stages.push("恢复");
    console.log("catch 捕获", msg, "恢复为 300");
    return 300;
  })
  .then((amount) => {
    stages.push("恢复后调整");
    console.log("阶段3 恢复后继续", amount);
    return amount > 200 ? amount - 100 : amount;
  })
  .finally(() => {
    stages.push("清理A");
    console.log("finally 清理 A 执行，链上值不变");
  })
  .then((amount) => {
    stages.push("提交");
    console.log("阶段4 提交金额", amount);
    return charge("PAY-9", amount);
  })
  .finally(() => {
    stages.push("清理B");
    console.log("finally 清理 B 执行");
  })
  .then((result) => {
    stages.push("完成");
    console.log("阶段5 支付单", result.note, "金额", result.amount);
    console.log("阶段记录", stages.join(">"));
    console.log("汇总 恢复次数", 1, "清理次数", 2);
  })
  .catch((error: unknown) => {
    const msg = error instanceof Error ? error.message : String(error);
    stages.push("兜底");
    console.log("兜底 catch", msg);
  });
