// Tests a day-end settlement flow: pull each channel's transactions concurrently (allSettled, increasing delays), settle successful channels serially, and count error channels separately.
interface SettlementChannel {
  id: string;
  delayMs: number;
  amounts: number[];
  broken: boolean;
}

interface SettledFetch {
  id: string;
  amounts: number[];
}

interface SettlementReport {
  id: string;
  ok: boolean;
  net: number;
  fee: number;
  note: string;
}

function formatMoney(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const rest = cents % 100;
  const tail = rest < 10 ? "0" + rest : String(rest);
  return yuan + "." + tail;
}

function fetchSettlementChannel(ch: SettlementChannel): Promise<SettledFetch> {
  return new Promise<SettledFetch>((resolve, reject) => {
    setTimeout(() => {
      if (ch.broken) {
        console.log("fetch", ch.id, "error");
        reject(new Error(ch.id + "-timeout"));
      } else {
        console.log("fetch", ch.id, "ok", ch.amounts.length);
        resolve({ id: ch.id, amounts: ch.amounts });
      }
    }, ch.delayMs);
  });
}

function settleOneAmount(amount: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      const fee = Math.floor(amount / 100);
      resolve(amount - fee);
    }, 1);
  });
}

async function settlementMain(): Promise<void> {
  const channels: SettlementChannel[] = [
    { id: "C1", delayMs: 0, amounts: [10000, 2500], broken: false },
    { id: "C2", delayMs: 1, amounts: [800], broken: true },
    { id: "C3", delayMs: 2, amounts: [4200, 3300], broken: false },
    { id: "C4", delayMs: 3, amounts: [900, 150], broken: false },
    { id: "C5", delayMs: 4, amounts: [70000], broken: true },
  ];
  console.log("settle-day-start", channels.length);
  const settled = await Promise.allSettled(channels.map((ch) => fetchSettlementChannel(ch)));
  const reports: SettlementReport[] = [];
  let netTotal = 0;
  let feeTotal = 0;
  let errorCount = 0;
  for (let i = 0; i < settled.length; i++) {
    const ch = channels[i];
    const item = settled[i];
    if (item.status === "rejected") {
      const reason: unknown = item.reason;
      const note = reason instanceof Error ? reason.message : String(reason);
      errorCount++;
      reports.push({ id: ch.id, ok: false, net: 0, fee: 0, note });
      console.log("channel", ch.id, "failed", note);
      continue;
    }
    let net = 0;
    let fee = 0;
    for (const amount of item.value.amounts) {
      const after = await settleOneAmount(amount);
      net += after;
      fee += amount - after;
      console.log("settled", ch.id, formatMoney(amount), "->", formatMoney(after));
    }
    netTotal += net;
    feeTotal += fee;
    reports.push({ id: ch.id, ok: true, net, fee, note: "已结算" });
    console.log("channel", ch.id, "net", formatMoney(net), "fee", formatMoney(fee));
  }
  const rows: string[] = [];
  for (const report of reports) {
    rows.push(report.id + (report.ok ? "=OK:" : "=ERR:") + formatMoney(report.net) + ":" + report.note);
  }
  console.log("report " + rows.join(">"));
  console.log("summary net " + formatMoney(netTotal) + " fee " + formatMoney(feeTotal) + " errors " + errorCount + " ok " + (reports.length - errorCount));
}

settlementMain();
