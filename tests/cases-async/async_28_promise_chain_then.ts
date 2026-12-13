// Tests a pure .then chain: return values pass along level by level, a promise returned in the chain is automatically unwrapped, and finally it all becomes a quote message.
interface QuoteLine {
  sku: string;
  qty: number;
  unit: number;
}

interface QuoteDraft {
  line: QuoteLine;
  gross: number;
}

function sleep28(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function loadLine(sku: string): Promise<QuoteLine> {
  return new Promise<QuoteLine>((resolve) => {
    setTimeout(() => {
      const qty = sku === "SKU-1" ? 3 : 2;
      const unit = sku === "SKU-1" ? 120 : 250;
      resolve({ sku, qty, unit });
    }, 1);
  });
}

function amountOf(line: QuoteLine): number {
  return line.qty * line.unit;
}

function discountOf(line: QuoteLine): number {
  if (line.qty >= 3) {
    return Math.floor(amountOf(line) / 10);
  }
  return 0;
}

const steps: string[] = [];

Promise.resolve("SKU-1")
  .then((sku) => {
    steps.push("取货号");
    console.log("步骤1 货号", sku);
    return loadLine(sku);
  })
  .then((line) => {
    steps.push("读明细");
    console.log("步骤2 明细", line.sku, line.qty + "x" + line.unit);
    const draft: QuoteDraft = { line, gross: amountOf(line) };
    return draft;
  })
  .then((draft) => {
    steps.push("算净额");
    const cut = discountOf(draft.line);
    const net = draft.gross - cut;
    console.log("步骤3 原价", draft.gross, "折扣", cut, "净额", net);
    return net;
  })
  .then((net) => {
    steps.push("二次展开");
    console.log("步骤4 净额直传", net);
    return Promise.resolve(net);
  })
  .then((net) => {
    steps.push("转文案");
    const text = "报价 净额 " + net + " 元";
    console.log("步骤5 文案", text);
    return text;
  })
  .then((text) => {
    steps.push("量长度");
    console.log("步骤6 文案长度", text.length);
    return text.length;
  })
  .then((length) => {
    console.log("链上步骤", steps.join(">"));
    console.log("汇总 步骤数", steps.length, "文案长度", length);
    console.log("是否全部完成", steps.length === 6);
  })
  .catch((error: unknown) => {
    const msg = error instanceof Error ? error.message : String(error);
    console.log("链失败", msg);
  });
