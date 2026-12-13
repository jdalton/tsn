// Tests a multi-stage async pipeline: an order is validated, then priced, then aggregated, with typed intermediate results passed between stages.
interface RawOrder {
  id: string;
  qtyText: string;
  priceText: string;
  couponPct: number;
}

interface ValidOrder {
  id: string;
  qty: number;
  unitPrice: number;
  couponPct: number;
}

interface PricedOrder {
  id: string;
  qty: number;
  gross: number;
  net: number;
}

interface PipelineSummary {
  accepted: number;
  rejected: number;
  units: number;
  gross: number;
  net: number;
}

function sleep30(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function toPositiveInt(text: string, field: string): number {
  if (text.length === 0) {
    throw new Error(field + "为空");
  }
  let value = 0;
  for (let i = 0; i < text.length; i++) {
    const digit = text.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) {
      throw new Error(field + "不是整数:" + text);
    }
    value = value * 10 + digit;
  }
  if (value <= 0) {
    throw new Error(field + "必须为正数");
  }
  return value;
}

async function validateOrder(raw: RawOrder): Promise<ValidOrder> {
  await sleep30(1);
  if (raw.id.length === 0) {
    throw new Error("缺少单号");
  }
  const qty = toPositiveInt(raw.qtyText, "数量");
  const unitPrice = toPositiveInt(raw.priceText, "单价");
  if (raw.couponPct < 0 || raw.couponPct > 50) {
    throw new Error("折扣越界 " + raw.couponPct);
  }
  return { id: raw.id, qty, unitPrice, couponPct: raw.couponPct };
}

async function priceOrder(order: ValidOrder): Promise<PricedOrder> {
  await sleep30(order.qty >= 5 ? 2 : 1);
  const gross = order.qty * order.unitPrice;
  const cut = Math.floor((gross * order.couponPct) / 100);
  return { id: order.id, qty: order.qty, gross, net: gross - cut };
}

async function runPipeline(orders: RawOrder[]): Promise<PipelineSummary> {
  const summary: PipelineSummary = { accepted: 0, rejected: 0, units: 0, gross: 0, net: 0 };
  for (const raw of orders) {
    try {
      const valid = await validateOrder(raw);
      console.log("校验通过", valid.id, "数量", valid.qty, "单价", valid.unitPrice);
      const priced = await priceOrder(valid);
      summary.accepted++;
      summary.units += priced.qty;
      summary.gross += priced.gross;
      summary.net += priced.net;
      console.log("定价完成", priced.id, "原价", priced.gross, "净额", priced.net);
    } catch (error) {
      summary.rejected++;
      const msg = error instanceof Error ? error.message : String(error);
      console.log("订单", raw.id, "被拒绝", msg);
    }
  }
  return summary;
}

async function main30(): Promise<void> {
  const orders: RawOrder[] = [
    { id: "A-01", qtyText: "2", priceText: "150", couponPct: 0 },
    { id: "A-02", qtyText: "6", priceText: "80", couponPct: 10 },
    { id: "A-03", qtyText: "x", priceText: "50", couponPct: 5 },
    { id: "A-04", qtyText: "3", priceText: "0", couponPct: 0 },
    { id: "A-05", qtyText: "1", priceText: "99", couponPct: 60 },
    { id: "A-06", qtyText: "", priceText: "20", couponPct: 0 },
    { id: "A-07", qtyText: "5", priceText: "60", couponPct: 20 },
  ];
  const summary = await runPipeline(orders);
  console.log("汇总 通过", summary.accepted, "拒绝", summary.rejected, "总件数", summary.units);
  console.log("金额 原价", summary.gross, "净额", summary.net, "折扣", summary.gross - summary.net);
  console.log("平均净额", summary.accepted > 0 ? Math.floor(summary.net / summary.accepted) : 0);
  console.log("通过率", summary.accepted + "/" + orders.length);
}

main30();
