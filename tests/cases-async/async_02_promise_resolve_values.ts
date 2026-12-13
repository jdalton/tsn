// Tests Promise.resolve wrapping numbers, strings, booleans and arrays: load the cashier configuration and let the then chain pass the return value along.
interface CheckoutConfig {
  storeName: string;
  taxRatePct: number;
  freeShipping: boolean;
  regions: string[];
}

function loadName(): Promise<string> {
  return Promise.resolve("青禾便利店");
}

function loadTaxRate(): Promise<number> {
  return Promise.resolve(9);
}

function loadFreeShipping(): Promise<boolean> {
  return Promise.resolve(true);
}

function loadRegions(): Promise<string[]> {
  return Promise.resolve(["东区", "西区", "南区"]);
}

async function loadConfig(): Promise<CheckoutConfig> {
  const name = await loadName();
  console.log("名称", name);
  const taxRatePct = await loadTaxRate();
  console.log("税率", taxRatePct);
  const freeShipping = await loadFreeShipping();
  console.log("包邮", freeShipping);
  const regions = await loadRegions();
  console.log("区域", regions.length, regions.join("/"));
  return { storeName: name, taxRatePct, freeShipping, regions };
}

async function mainCheckout(): Promise<void> {
  const config = await loadConfig();
  const prices: number[] = [320, 88, 1299];
  let subtotal = 0;
  for (const price of prices) {
    subtotal += price;
  }
  const coupon = await Promise.resolve(subtotal)
    .then((value) => (value > 1000 ? value - 30 : value))
    .then((value) => value + (config.freeShipping ? 0 : 12));
  const tax = Math.floor((coupon * config.taxRatePct) / 100);
  const total = coupon + tax;
  const points = await Promise.resolve(total)
    .then((value) => Math.floor(value / 10))
    .then((value) => value + prices.length);
  const greeting = await Promise.resolve("会员")
    .then((text) => text + "-" + config.regions[0])
    .then((text) => text + "-" + config.storeName);
  console.log("小计", subtotal, "优惠后", coupon, "税", tax, "合计", total);
  console.log("积分", points, "问候", greeting);
  console.log("分支", config.freeShipping, "税率为零", config.taxRatePct === 0);
}

mainCheckout();
