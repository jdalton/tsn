// Tests in narrowing: order lines are split by a gift field into gift/paid kinds, and paid lines then look at an optional coupon.
interface PaidLine {
  sku: string;
  qty: number;
  unitPrice: number;
  coupon?: string;
}

interface GiftLine {
  sku: string;
  qty: number;
  gift: string;
}

type Line = PaidLine | GiftLine;

function isGift(line: Line): line is GiftLine {
  return "gift" in line;
}

const lines: Line[] = [
  { sku: "kb-01", qty: 2, unitPrice: 40 },
  { sku: "mouse-02", qty: 1, unitPrice: 25, coupon: "SAVE5" },
  { sku: "pad-03", qty: 3, unitPrice: 8, coupon: "BULK" },
  { sku: "cable-04", qty: 1, gift: "welcome" },
  { sku: "dock-05", qty: 1, unitPrice: 120 },
  { sku: "cap-06", qty: 5, gift: "promo" },
  { sku: "stand-07", qty: 2, unitPrice: 30, coupon: "VIP" },
];

let paidQty = 0;
let giftQty = 0;
let paidTotal = 0;
let couponLines = 0;
let giftLines = 0;
let skuText = "";
for (const line of lines) {
  if (isGift(line)) {
    giftLines++;
    giftQty += line.qty;
    const piece = line.sku + "+" + line.gift;
    skuText = skuText.length === 0 ? piece : skuText + "," + piece;
  } else {
    paidQty += line.qty;
    paidTotal += line.qty * line.unitPrice;
    if ("coupon" in line) couponLines++;
    const piece = line.sku + "=" + line.qty * line.unitPrice;
    skuText = skuText.length === 0 ? piece : skuText + "," + piece;
  }
}
const avgPaidUnit = paidTotal / paidQty;
const giftShare = giftQty / (paidQty + giftQty);
console.log("lines", lines.length, "paidQty", paidQty, "giftQty", giftQty, "giftLines", giftLines);
console.log("paidTotal", paidTotal, "couponLines", couponLines, "avgPaidUnit", avgPaidUnit);
console.log("giftShare", giftShare, "skus", skuText);
