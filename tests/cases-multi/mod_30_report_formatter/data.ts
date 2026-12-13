// Data module: provides fixed quarterly sales records (region, month, amount, order count) for statistics and report layout.
export interface SaleRecord {
  region: string;
  month: string;
  amount: number;
  orders: number;
}

export const SALES: SaleRecord[] = [
  { region: "华东", month: "一月", amount: 128000, orders: 320 },
  { region: "华东", month: "二月", amount: 142500, orders: 351 },
  { region: "华东", month: "三月", amount: 156800, orders: 380 },
  { region: "华南", month: "一月", amount: 96500, orders: 240 },
  { region: "华南", month: "二月", amount: 103200, orders: 258 },
  { region: "华南", month: "三月", amount: 118400, orders: 296 },
  { region: "华北", month: "一月", amount: 87200, orders: 218 },
  { region: "华北", month: "二月", amount: 91800, orders: 230 },
  { region: "华北", month: "三月", amount: 99500, orders: 249 },
  { region: "西部", month: "一月", amount: 54300, orders: 136 },
  { region: "西部", month: "二月", amount: 58900, orders: 147 },
  { region: "西部", month: "三月", amount: 64100, orders: 160 },
];
