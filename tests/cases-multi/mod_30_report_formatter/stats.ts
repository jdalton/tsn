// Statistics module: aggregates sales and order counts by region, computing proportions, per-order averages, and the best and worst regions.
import type { SaleRecord } from "./data.ts";

export interface RegionStat {
  region: string;
  amount: number;
  orders: number;
  shareBp: number;
  avgOrder: number;
}

export interface Summary {
  rows: RegionStat[];
  totalAmount: number;
  totalOrders: number;
  bestRegion: string;
  bestAmount: number;
  worstRegion: string;
  worstAmount: number;
}

export function summarize(records: SaleRecord[]): Summary {
  const regions: string[] = [];
  const amounts: number[] = [];
  const orderCounts: number[] = [];

  for (const record of records) {
    let index = -1;
    for (let i = 0; i < regions.length; i++) {
      if (regions[i] === record.region) {
        index = i;
        break;
      }
    }
    if (index < 0) {
      regions.push(record.region);
      amounts.push(0);
      orderCounts.push(0);
      index = regions.length - 1;
    }
    amounts[index] += record.amount;
    orderCounts[index] += record.orders;
  }

  let totalAmount = 0;
  let totalOrders = 0;
  for (let i = 0; i < regions.length; i++) {
    totalAmount += amounts[i];
    totalOrders += orderCounts[i];
  }

  const rows: RegionStat[] = [];
  let bestIndex = 0;
  let worstIndex = 0;
  for (let i = 0; i < regions.length; i++) {
    const amount = amounts[i];
    const orders = orderCounts[i];
    const shareBp = totalAmount === 0 ? 0 : Math.floor((amount * 10000) / totalAmount);
    const avgOrder = orders === 0 ? 0 : Math.floor(amount / orders);
    rows.push({
      region: regions[i],
      amount: amount,
      orders: orders,
      shareBp: shareBp,
      avgOrder: avgOrder,
    });
    if (amount > amounts[bestIndex]) bestIndex = i;
    if (amount < amounts[worstIndex]) worstIndex = i;
  }

  return {
    rows: rows,
    totalAmount: totalAmount,
    totalOrders: totalOrders,
    bestRegion: regions[bestIndex],
    bestAmount: amounts[bestIndex],
    worstRegion: regions[worstIndex],
    worstAmount: amounts[worstIndex],
  };
}
