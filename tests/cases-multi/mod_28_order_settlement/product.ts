// Product catalog module: registers product id, name, unit price (cents) and tax rate (basis points), and provides lookup by id.
export interface Product {
  id: string;
  name: string;
  priceCents: number;
  taxBp: number;
}

const CATALOG: Product[] = [
  { id: "P-100", name: "机械键盘", priceCents: 29900, taxBp: 1300 },
  { id: "P-200", name: "无线鼠标", priceCents: 8900, taxBp: 1300 },
  { id: "P-300", name: "显示器", priceCents: 129900, taxBp: 1300 },
  { id: "P-400", name: "USB 线", priceCents: 1900, taxBp: 900 },
  { id: "P-500", name: "耳机", priceCents: 45900, taxBp: 1300 },
  { id: "P-600", name: "支架", priceCents: 15900, taxBp: 900 },
];

export function findProduct(id: string): Product | undefined {
  for (const product of CATALOG) {
    if (product.id === id) return product;
  }
  return undefined;
}

export function catalogSize(): number {
  return CATALOG.length;
}
