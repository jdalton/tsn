// Tests a serial batch-processing worker: takes items from the queue one by one, awaits each, and prints each item's status plus the accumulated count and amount.
interface Parcel {
  id: string;
  units: number;
  unitPrice: number;
  fragile: boolean;
}

interface ProcessResult {
  id: string;
  status: string;
  amount: number;
}

const queue: Parcel[] = [
  { id: "P-01", units: 2, unitPrice: 45, fragile: false },
  { id: "P-02", units: 6, unitPrice: 30, fragile: true },
  { id: "P-03", units: 1, unitPrice: 120, fragile: false },
  { id: "P-04", units: 8, unitPrice: 15, fragile: false },
  { id: "P-05", units: 3, unitPrice: 60, fragile: true },
];

function sleep26(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function pickAndCheck(parcel: Parcel): Promise<string> {
  await sleep26(1);
  if (parcel.units <= 0 || parcel.unitPrice <= 0) {
    return "数据异常";
  }
  if (parcel.fragile) {
    return "易碎加急";
  }
  return "常规";
}

async function processOne(parcel: Parcel): Promise<ProcessResult> {
  const status = await pickAndCheck(parcel);
  let amount = parcel.units * parcel.unitPrice;
  if (status === "易碎加急") {
    amount += 15;
    await sleep26(2);
  }
  if (parcel.units >= 6) {
    amount -= 20;
    await sleep26(2);
  }
  return { id: parcel.id, status, amount };
}

async function main26(): Promise<void> {
  let processed = 0;
  let totalUnits = 0;
  let totalAmount = 0;
  let fragileCount = 0;
  const statusCount = new Map<string, number>();

  for (const parcel of queue) {
    const result = await processOne(parcel);
    processed++;
    totalUnits += parcel.units;
    totalAmount += result.amount;
    if (parcel.fragile) {
      fragileCount++;
    }
    const seen = statusCount.get(result.status);
    statusCount.set(result.status, seen === undefined ? 1 : seen + 1);
    console.log(
      "处理",
      result.id,
      "状态",
      result.status,
      "金额",
      result.amount,
      "累计件数",
      totalUnits,
      "累计金额",
      totalAmount,
    );
    await sleep26(1);
  }

  console.log("处理完成", processed, "条，队列剩余", queue.length - processed);
  console.log("件数合计", totalUnits, "金额合计", totalAmount, "易碎件", fragileCount);
  const statusParts: string[] = [];
  for (const [name, count] of statusCount) {
    statusParts.push(name + ":" + count);
  }
  console.log("状态分布", statusParts.join(" "));
  console.log("平均每条件数", Math.floor(totalUnits / processed), "平均金额", Math.floor(totalAmount / processed));
}

main26();
