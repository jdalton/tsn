// Tests the enter/exit order of awaiting several async function calls in succession: each function awaits one more level inside.
interface WarehouseRow {
  id: string;
  qty: number;
}

let stockSeq = 0;
const stockTrail: string[] = [];

function stockMark(text: string): void {
  stockSeq++;
  stockTrail.push(stockSeq + " " + text);
  console.log("步骤 " + stockSeq + " " + text);
}

function stockWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Innermost: read one row of inventory, and yield once after entering.
async function readWarehouseRow(id: string): Promise<WarehouseRow> {
  stockMark("readRow 进入 " + id);
  await stockWait(0);
  stockMark("readRow 的 await 返回 " + id);
  const qty = id.length;
  stockMark("readRow 退出 " + id + " 数量 " + qty);
  return { id, qty };
}

// Middle layer: await readWarehouseRow twice in succession.
async function loadPurchaseOrder(id: string): Promise<number> {
  stockMark("loadOrder 进入 " + id);
  const head = await readWarehouseRow(id + "-A");
  stockMark("loadOrder 拿到 " + head.id);
  const tail = await readWarehouseRow(id + "-B");
  stockMark("loadOrder 拿到 " + tail.id);
  const total = head.qty + tail.qty;
  stockMark("loadOrder 退出 " + id + " 合计 " + total);
  return total;
}

async function runNestedLoads(): Promise<void> {
  stockMark("main 同步开始");
  const ids: string[] = ["O1", "O2"];
  let grand = 0;
  for (const id of ids) {
    stockMark("main 请求 " + id);
    const total = await loadPurchaseOrder(id);
    grand += total;
    stockMark("main 收到 " + id + " 合计 " + total);
  }
  stockMark("main 全部完成");
  console.log("订单数", ids.length, "总件数", grand, "步骤总数", stockSeq);
  console.log("平均件数", Math.floor(grand / ids.length));
  console.log("顺序", stockTrail.join(">"));
}

runNestedLoads();
