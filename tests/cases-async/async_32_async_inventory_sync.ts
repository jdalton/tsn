// Tests concurrent reads of multiple warehouse inventories with Promise.allSettled: merge stock for the same SKU, report out-of-stock and count offline warehouses.
interface Warehouse {
  name: string;
  sku: string;
  stock: number;
  online: boolean;
}

interface Demand {
  sku: string;
  need: number;
}

function fetchStock(warehouse: Warehouse, delay: number): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (warehouse.online) {
        resolve(warehouse.stock);
      } else {
        reject(new Error(warehouse.name + " 离线"));
      }
    }, delay);
  });
}

async function syncInventory(warehouses: Warehouse[], demands: Demand[]): Promise<void> {
  const tasks: Promise<number>[] = [];
  for (let i = 0; i < warehouses.length; i++) {
    tasks.push(fetchStock(warehouses[i], i + 1));
  }
  const settled = await Promise.allSettled(tasks);
  const stockBySku = new Map<string, number>();
  const failures: string[] = [];
  let fulfilled = 0;
  for (let i = 0; i < settled.length; i++) {
    const result = settled[i];
    const warehouse = warehouses[i];
    if (result.status === "fulfilled") {
      const merged = stockBySku.get(warehouse.sku);
      const base = merged === undefined ? 0 : merged;
      stockBySku.set(warehouse.sku, base + result.value);
      fulfilled++;
      console.log("仓库", warehouse.name, "SKU", warehouse.sku, "库存", result.value);
    } else {
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      failures.push(warehouse.name + ":" + reason);
      console.log("仓库", warehouse.name, "读取失败", reason);
    }
  }
  let shortageCount = 0;
  let totalNeed = 0;
  let totalHave = 0;
  for (const demand of demands) {
    const have = stockBySku.get(demand.sku);
    const available = have === undefined ? 0 : have;
    const shortage = demand.need - available;
    totalNeed += demand.need;
    totalHave += available;
    if (shortage > 0) {
      shortageCount++;
      console.log("缺货", demand.sku, "需求", demand.need, "可用", available, "缺", shortage);
    } else {
      console.log("充足", demand.sku, "需求", demand.need, "可用", available);
    }
  }
  const failed = settled.length - fulfilled;
  console.log("成功仓库", fulfilled, "失败仓库", failed, "失败明细", failures.join("|"));
  console.log("SKU 数", stockBySku.size, "缺货 SKU", shortageCount);
  console.log("总需求", totalNeed, "总可用", totalHave, "满足率", Math.floor((totalHave * 100) / totalNeed) + "%");
}

async function mainInventorySync(): Promise<void> {
  const warehouses: Warehouse[] = [
    { name: "北仓", sku: "PEN", stock: 40, online: true },
    { name: "南仓", sku: "PEN", stock: 25, online: true },
    { name: "东仓", sku: "BAG", stock: 12, online: true },
    { name: "西仓", sku: "BAG", stock: 8, online: false },
    { name: "中仓", sku: "INK", stock: 6, online: true },
  ];
  const demands: Demand[] = [
    { sku: "PEN", need: 60 },
    { sku: "BAG", need: 15 },
    { sku: "INK", need: 10 },
    { sku: "PAD", need: 3 },
  ];
  await syncInventory(warehouses, demands);
  console.log("库存同步完成");
}

mainInventorySync();
