// Order service module: validates quantity, checks inventory, verifies the coupon and balance, and throws different application error subclasses on failure.
import { NotFoundError, PaymentError, ValidationError } from "./errors.ts";
import { availableOf, findItem, takeStock } from "./stock.ts";

export interface OrderInput {
  sku: string;
  qty: number;
  coupon: string;
  wallet: number;
}

const VALID_COUPONS = ["SAVE10", "SAVE25"];

export function placeOrder(input: OrderInput): string {
  if (input.qty <= 0) {
    throw new ValidationError("购买数量必须为正", "E_QTY", "qty");
  }

  const item = findItem(input.sku);
  if (item === undefined) {
    throw new NotFoundError("商品不存在: " + input.sku, "E_SKU", input.sku);
  }

  if (input.coupon !== "" && VALID_COUPONS.indexOf(input.coupon) < 0) {
    throw new ValidationError("优惠券无效: " + input.coupon, "E_COUPON", "coupon");
  }

  if (input.qty > availableOf(input.sku)) {
    throw new ValidationError(
      "库存不足，仅剩 " + availableOf(input.sku),
      "E_STOCK",
      "qty",
    );
  }

  let cost = item.price * input.qty;
  if (input.coupon === "SAVE10") cost -= 10;
  if (input.coupon === "SAVE25") cost -= 25;
  if (cost < 0) cost = 0;

  if (input.wallet < cost) {
    throw new PaymentError(
      "余额不足，需 " + cost + " 现有 " + input.wallet,
      "E_PAY",
      input.wallet > 0,
    );
  }

  if (!takeStock(input.sku, input.qty)) {
    throw new ValidationError("库存预占失败", "E_STOCK", "qty");
  }

  return input.sku + " " + item.name + " x" + input.qty + " 实付 " + cost;
}
