// Parse stage module: converts the quantity and unit-price text into integers; invalid records keep the reason and are marked as failed.
import type { ParsedRecord, SplitRecord } from "./types.ts";

export function parseStage(split: SplitRecord): ParsedRecord {
  const qty = Number(split.qtyText);
  const price = Number(split.priceText);
  let problem = "";
  if (split.name === "") {
    problem = "名称缺失";
  } else if (split.qtyText === "" || !Number.isInteger(qty) || qty <= 0) {
    problem = "数量非法";
  } else if (split.priceText === "" || !Number.isInteger(price) || price < 0) {
    problem = "单价非法";
  }
  return {
    seq: split.seq,
    name: split.name,
    qty: qty,
    price: price,
    ok: problem === "",
    problem: problem,
  };
}
