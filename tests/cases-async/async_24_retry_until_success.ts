// Tests retry-until-success: an async fetch step that fails based on call count, printing each attempt and getting the result within the limit.
interface AttemptRecord {
  round: number;
  ok: boolean;
  detail: string;
}

class GatewayError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "GatewayError";
    this.code = code;
  }
}

function sleep24(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function formatRecords(records: AttemptRecord[]): string {
  const parts: string[] = [];
  for (const record of records) {
    parts.push(record.round + (record.ok ? "成功" : "失败"));
  }
  return parts.join(">");
}

let gatewayCalls = 0;

async function fetchRate(): Promise<number> {
  gatewayCalls++;
  const round = gatewayCalls;
  await sleep24(1);
  if (round < 3) {
    throw new GatewayError("网关未就绪 第" + round + "次", "E" + round);
  }
  return 725;
}

async function retryRate(maxTries: number): Promise<number> {
  const records: AttemptRecord[] = [];
  let lastCode = "none";
  for (let round = 1; round <= maxTries; round++) {
    try {
      const value = await fetchRate();
      records.push({ round, ok: true, detail: "rate=" + value });
      console.log("尝试", round, "成功 rate=" + value);
      console.log("尝试轨迹", formatRecords(records));
      return value;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const code = error instanceof GatewayError ? error.code : "unknown";
      lastCode = code;
      records.push({ round, ok: false, detail: msg + " code=" + code });
      console.log("尝试", round, "失败", msg, "code=" + code);
    }
  }
  throw new Error("重试耗尽，最后错误码 " + lastCode);
}

async function main24(): Promise<void> {
  const rate = await retryRate(4);
  const failures = gatewayCalls - 1;
  console.log("最终汇率", rate);
  console.log("调用次数", gatewayCalls, "成功次数", 1, "失败次数", failures);
  console.log("成功判定", rate > 700 ? "汇率在合理区间" : "汇率异常");
  console.log("平均每次尝试的汇率", Math.floor(rate / gatewayCalls));
}

main24();
