// Tests cross-file error classes: errors defines an error family extending Error, service throws them, and main classifies and counts them with instanceof.
import type { OrderInput } from "./service.ts";
import {
  AppError,
  NotFoundError,
  PaymentError,
  ValidationError,
} from "./errors.ts";
import { placeOrder } from "./service.ts";
import { availableOf } from "./stock.ts";

const orders: OrderInput[] = [
  { sku: "A-1", qty: 2, coupon: "", wallet: 1000 },
  { sku: "A-1", qty: 0, coupon: "", wallet: 1000 },
  { sku: "Z-9", qty: 1, coupon: "", wallet: 1000 },
  { sku: "D-4", qty: 1, coupon: "", wallet: 100 },
  { sku: "D-4", qty: 1, coupon: "BAD", wallet: 1000 },
  { sku: "B-2", qty: 3, coupon: "", wallet: 1000 },
  { sku: "C-3", qty: 1, coupon: "", wallet: 1000 },
  { sku: "A-1", qty: 1, coupon: "SAVE25", wallet: 500 },
];

let ok = 0;
let validation = 0;
let notFound = 0;
let payment = 0;
let other = 0;
let retryable = 0;
let appErrors = 0;
let errorLike = 0;
const codes: string[] = [];
const seen: string[] = [];

for (const order of orders) {
  try {
    const line = placeOrder(order);
    ok += 1;
    console.log("成功 " + line);
  } catch (error) {
    if (error instanceof Error) errorLike += 1;
    if (error instanceof ValidationError) {
      validation += 1;
      console.log(
        "校验失败 " + error.code + " 字段=" + error.field + " " + error.message,
      );
    } else if (error instanceof NotFoundError) {
      notFound += 1;
      console.log("查无商品 " + error.code + " 键=" + error.key + " " + error.message);
    } else if (error instanceof PaymentError) {
      payment += 1;
      if (error.retryable) retryable += 1;
      console.log("支付失败 " + error.code + " 可重试=" + error.retryable);
    } else if (error instanceof AppError) {
      other += 1;
      console.log("其它应用错误 " + error.describe());
    } else {
      other += 1;
      console.log("未知错误类型");
    }

    if (error instanceof AppError) {
      appErrors += 1;
      codes.push(error.code);
      if (seen.indexOf(error.code) < 0) seen.push(error.code);
    }
  }
}

console.log("==== 统计 ====");
console.log(
  "订单 " + orders.length + " 成功 " + ok + " 校验 " + validation +
    " 查无 " + notFound + " 支付 " + payment + " 其它 " + other,
);
console.log("应用错误 " + appErrors + " 可重试支付 " + retryable);
console.log("错误码 " + codes.join(","));
console.log("去重错误码 " + seen.join(",") + " 共 " + seen.length + " 种");

console.log("确认 Error 实例 " + errorLike + " 个");
console.log("A-1 剩余库存 " + availableOf("A-1"));
console.log("B-2 剩余库存 " + availableOf("B-2"));
console.log("C-3 剩余库存 " + availableOf("C-3"));
