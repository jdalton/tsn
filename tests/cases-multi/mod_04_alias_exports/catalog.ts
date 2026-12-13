// Spare-parts catalog module: lists common spares' SKU, name, safety stock and opening quantity, as the data source for setting up accounts.
export interface Part {
  sku: string;
  name: string;
  safetyStock: number;
  onHand: number;
}

export const PARTS: Part[] = [
  { sku: "BRG-6204", name: "深沟球轴承", safetyStock: 40, onHand: 26 },
  { sku: "BLT-M8", name: "内六角螺栓", safetyStock: 120, onHand: 90 },
  { sku: "FLT-011", name: "液压滤芯", safetyStock: 18, onHand: 9 },
  { sku: "SEL-330", name: "骨架油封", safetyStock: 60, onHand: 44 },
  { sku: "CHN-08A", name: "传动链条", safetyStock: 12, onHand: 7 },
  { sku: "MOT-750", name: "伺服电机", safetyStock: 5, onHand: 3 },
];

export function initialUnits(parts: Part[]): number {
  let total = 0;
  for (const part of parts) total += part.onHand;
  return total;
}
