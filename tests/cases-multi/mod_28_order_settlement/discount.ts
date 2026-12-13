// Discount module: gives a tiered discount rate by order subtotal, parses the coupon face value and checks the threshold, computing everything in cents and basis points.
export interface DiscountPlan {
  rateBp: number;
  couponCents: number;
  note: string;
}

export function planFor(subtotalCents: number, coupon: string): DiscountPlan {
  let rateBp = 0;
  if (subtotalCents >= 100000) {
    rateBp = 1200;
  } else if (subtotalCents >= 50000) {
    rateBp = 800;
  } else if (subtotalCents >= 20000) {
    rateBp = 300;
  }

  let couponCents = 0;
  let note = "无券";
  if (coupon === "SAVE1000") {
    couponCents = 1000;
    note = "满 200 减 10";
  } else if (coupon === "SAVE2500") {
    couponCents = 2500;
    note = "满 500 减 25";
  } else if (coupon === "HALF50") {
    couponCents = 5000;
    note = "满 1000 减 50";
  } else if (coupon !== "") {
    note = "无效券";
  }

  if (couponCents > 0 && subtotalCents < couponCents * 20) {
    couponCents = 0;
    note = note + " 未达门槛";
  }

  return { rateBp: rateBp, couponCents: couponCents, note: note };
}
