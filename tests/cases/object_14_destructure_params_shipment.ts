// Tests function parameter destructuring: receive the shipment object directly by field and compute the cost.
interface Shipment {
  id: number;
  weight: number;
  zone: number;
  express: boolean;
}

interface ShipmentSummary {
  id: number;
  cost: number;
  etaDays: number;
}

function baseCost({ weight, zone }: Shipment): number {
  return weight * 3 + zone * 10;
}

function shippingCost({ weight, zone, express }: Shipment): number {
  let cost = baseCost({ id: 0, weight, zone, express: false });
  if (express) cost = cost + 25;
  return cost;
}

function eta({ zone, express }: Shipment): number {
  const days = zone <= 2 ? 1 : 3;
  return express ? days : days + 2;
}

function summarize(s: Shipment): ShipmentSummary {
  return { id: s.id, cost: shippingCost(s), etaDays: eta(s) };
}

const shipments: Shipment[] = [
  { id: 10, weight: 2, zone: 1, express: true },
  { id: 11, weight: 5, zone: 3, express: false },
  { id: 12, weight: 1, zone: 2, express: false },
  { id: 13, weight: 8, zone: 4, express: true },
];

let costTotal = 0;
let maxEta = 0;
for (const s of shipments) {
  const summary = summarize(s);
  costTotal += summary.cost;
  if (summary.etaDays > maxEta) maxEta = summary.etaDays;
  console.log("ship " + summary.id + " cost " + summary.cost + " eta " + summary.etaDays);
}
console.log("total " + costTotal + " maxEta " + maxEta + " count " + shipments.length);
console.log("check " + (shippingCost(shipments[0]) === 41) + " expressEta " + eta(shipments[0]));
