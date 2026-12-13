// Tests awaiting one by one in a for loop to accumulate postings: print a subtotal immediately after each one, then aggregate total, average and peak; fully serial.
interface Entry13 {
  id: string;
  amount: number;
}

function pause13(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function post13(entry: Entry13, order: number): Promise<number> {
  await pause13(order % 3);
  const fee = Math.floor(entry.amount / 100);
  return entry.amount - fee;
}

async function main13(): Promise<void> {
  const entries: Entry13[] = [
    { id: "E-01", amount: 1280 },
    { id: "E-02", amount: 430 },
    { id: "E-03", amount: 2560 },
    { id: "E-04", amount: 990 },
    { id: "E-05", amount: 1710 },
    { id: "E-06", amount: 640 },
  ];
  let total = 0;
  let peak = 0;
  let peakId = "";
  const lines: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const net = await post13(entry, i);
    total += net;
    if (net > peak) {
      peak = net;
      peakId = entry.id;
    }
    lines.push(entry.id + "=" + net);
    console.log("第" + (i + 1) + "笔", entry.id, "净额", net, "小计", total);
  }
  console.log("明细", lines.join(" "));
  console.log("总额", total, "均值", Math.floor(total / entries.length));
  console.log("峰值", peak, "来自", peakId, "笔数", entries.length);
}

main13();
