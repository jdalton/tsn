// Tests Promise.any with all failing: all three payment channels reject; the thrown AggregateError is recognized in catch and the failure details are counted.
interface Channel {
  name: string;
  delayMs: number;
  code: string;
}

function payVia(channel: Channel): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    setTimeout(() => {
      reject(new Error(channel.name + " 拒绝 " + channel.code));
    }, channel.delayMs);
  });
}

async function mainPayAny(): Promise<void> {
  const channels: Channel[] = [
    { name: "银联", delayMs: 0, code: "E51" },
    { name: "微信", delayMs: 1, code: "E52" },
    { name: "支付宝", delayMs: 2, code: "E53" },
  ];
  const tasks: Promise<string>[] = [];
  for (const channel of channels) {
    tasks.push(payVia(channel));
  }
  let failedChannels = 0;
  try {
    const receipt = await Promise.any(tasks);
    console.log("支付成功", receipt);
  } catch (e) {
    console.log("收到异常", e instanceof Error, "是聚合错误", e instanceof AggregateError);
    const reasons: unknown[] = e instanceof AggregateError ? e.errors : [];
    const details: string[] = [];
    for (const reason of reasons) {
      details.push(reason instanceof Error ? reason.message : String(reason));
    }
    failedChannels = reasons.length;
    console.log("失败渠道数", reasons.length, "与总数一致", reasons.length === channels.length);
    console.log("失败明细", details.join("; "));
  }
  console.log("尝试渠道", channels.length, "全部失败", failedChannels === channels.length);
  console.log("结论", failedChannels > 0 ? "换渠道重试" : "无需重试");
}

mainPayAny();
