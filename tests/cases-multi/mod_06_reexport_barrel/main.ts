// Tests barrel re-exporting: main imports only from the barrel, which re-exports the weight and zone modules' symbols uniformly.
import type { Parcel } from "./barrel.ts";
import { billableGrams, freightCents, routeLabel, volumetricGrams, zoneFor } from "./barrel.ts";

interface Shipment {
  parcel: Parcel;
  city: string;
}

const shipments: Shipment[] = [
  {
    parcel: { code: "SF-01", actualGrams: 850, lengthCm: 20, widthCm: 15, heightCm: 10 },
    city: "上海",
  },
  {
    parcel: { code: "SF-02", actualGrams: 2600, lengthCm: 30, widthCm: 20, heightCm: 15 },
    city: "杭州",
  },
  {
    parcel: { code: "SF-03", actualGrams: 1200, lengthCm: 50, widthCm: 40, heightCm: 30 },
    city: "广州",
  },
  {
    parcel: { code: "SF-04", actualGrams: 4800, lengthCm: 35, widthCm: 35, heightCm: 25 },
    city: "北京",
  },
  {
    parcel: { code: "SF-05", actualGrams: 650, lengthCm: 45, widthCm: 30, heightCm: 20 },
    city: "乌鲁木齐",
  },
  {
    parcel: { code: "SF-06", actualGrams: 5200, lengthCm: 25, widthCm: 20, heightCm: 20 },
    city: "南京",
  },
];

function formatCents(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const fen = cents % 100;
  const fenText = fen < 10 ? "0" + fen : "" + fen;
  return yuan + "." + fenText;
}

let total = 0;
let remoteCount = 0;
let volumetricWins = 0;

for (const shipment of shipments) {
  const parcel = shipment.parcel;
  const volumetric = volumetricGrams(parcel);
  const billable = billableGrams(parcel);
  const freight = freightCents(parcel, shipment.city);
  total += freight;
  if (zoneFor(shipment.city) === "偏远") remoteCount += 1;
  if (volumetric > parcel.actualGrams) volumetricWins += 1;
  console.log(
    routeLabel(parcel, shipment.city) +
      " 实重 " +
      parcel.actualGrams +
      "g 体积重 " +
      volumetric +
      "g 计费 " +
      billable +
      "g 运费 " +
      formatCents(freight),
  );
}

console.log("----------");
console.log("包裹数 " + shipments.length + "，运费合计 " + formatCents(total));
console.log("平均运费 " + formatCents(Math.floor(total / shipments.length)));
console.log("按体积计费 " + volumetricWins + " 件，偏远件 " + remoteCount + " 件");

let heaviest = shipments[0];
for (const shipment of shipments) {
  if (billableGrams(shipment.parcel) > billableGrams(heaviest.parcel)) heaviest = shipment;
}
console.log("最重计费包裹 " + heaviest.parcel.code + " " + billableGrams(heaviest.parcel) + "g");
