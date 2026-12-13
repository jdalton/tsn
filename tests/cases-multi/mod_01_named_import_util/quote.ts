// Quote-line module: takes discount, tax rate and shipping from the tool module, computes all amounts of one quote line and assembles them into text.
import { VAT_PCT, discountPctFor, formatCents, percentOf, shippingFor } from "./util.ts";

export interface QuoteLine {
  sku: string;
  qty: number;
  unitCents: number;
  discountPct: number;
  goodsCents: number;
  netCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
}

export function buildLine(sku: string, qty: number, unitCents: number, member: boolean): QuoteLine {
  const gross = qty * unitCents;
  const discountPct = discountPctFor(qty, member);
  const netCents = gross - percentOf(gross, discountPct);
  const taxCents = percentOf(netCents, VAT_PCT);
  const shippingCents = shippingFor(netCents);
  return {
    sku,
    qty,
    unitCents,
    discountPct,
    goodsCents: gross,
    netCents,
    taxCents,
    shippingCents,
    totalCents: netCents + taxCents + shippingCents,
  };
}

export function describeLine(line: QuoteLine): string {
  const discountText = line.discountPct > 0 ? "-" + line.discountPct + "%" : "无折扣";
  return (
    line.sku +
    " x" +
    line.qty +
    " 单价 " +
    formatCents(line.unitCents) +
    " " +
    discountText +
    " 净额 " +
    formatCents(line.netCents) +
    " 税 " +
    formatCents(line.taxCents) +
    " 运费 " +
    formatCents(line.shippingCents) +
    " 合计 " +
    formatCents(line.totalCents)
  );
}
