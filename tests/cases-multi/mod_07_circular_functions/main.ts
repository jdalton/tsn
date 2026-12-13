// Tests circular imports: underwriting and risk import each other's functions, calling them only inside function bodies, and work thanks to declaration hoisting.
import { ADMIN_FEE_CENTS, baseRatePerMille, premiumCents } from "./underwriting.ts";
import { ageFactorBp, riskFactorBp, vehicleFactorBp } from "./risk.ts";

interface Driver {
  name: string;
  age: number;
  group: number;
  coverageCents: number;
}

const drivers: Driver[] = [
  { name: "车主甲", age: 23, group: 3, coverageCents: 20000000 },
  { name: "车主乙", age: 34, group: 2, coverageCents: 10000000 },
  { name: "车主丙", age: 46, group: 1, coverageCents: 30000000 },
  { name: "车主丁", age: 58, group: 4, coverageCents: 50000000 },
  { name: "车主戊", age: 29, group: 2, coverageCents: 15000000 },
  { name: "车主己", age: 67, group: 1, coverageCents: 8000000 },
];

function formatCents(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const fen = cents % 100;
  const fenText = fen < 10 ? "0" + fen : "" + fen;
  return "¥" + yuan + "." + fenText;
}

let totalPremium = 0;
let highestName = "";
let highestPremium = 0;

for (const driver of drivers) {
  const premium = premiumCents(driver.coverageCents, driver.age, driver.group);
  totalPremium += premium;
  if (premium > highestPremium) {
    highestPremium = premium;
    highestName = driver.name;
  }
  const rate = baseRatePerMille(driver.coverageCents);
  console.log(driver.name + " 年龄 " + driver.age + " 车型组 " + driver.group + " 保额 " + formatCents(driver.coverageCents));
  console.log(
    "  基准费率 " +
      rate +
      "‰ 年龄系数 " +
      ageFactorBp(driver.age) +
      " 车型系数 " +
      vehicleFactorBp(driver.group) +
      " 综合系数 " +
      riskFactorBp(driver.age, driver.group),
  );
  console.log("  实收保费 " + formatCents(premium));
}

console.log("----------");
console.log("保单数 " + drivers.length);
console.log("保费合计 " + formatCents(totalPremium));
console.log("平均保费 " + formatCents(Math.floor(totalPremium / drivers.length)));
console.log("最高保费 " + highestName + " " + formatCents(highestPremium));
console.log("每单管理费 " + formatCents(ADMIN_FEE_CENTS));

let youngDrivers = 0;
for (const driver of drivers) {
  if (driver.age < 30) youngDrivers += 1;
}
console.log("年轻车主 " + youngDrivers + " 人");
