// Test iterating objects with Object.keys/Object.entries: aggregate order amounts by region and channel.
interface Order {
  id: number;
  region: string;
  channel: string;
  cents: number;
}

const orders: Order[] = [
  { id: 1, region: "east", channel: "web", cents: 1200 },
  { id: 2, region: "west", channel: "app", cents: 800 },
  { id: 3, region: "east", channel: "app", cents: 2300 },
  { id: 4, region: "north", channel: "web", cents: 450 },
  { id: 5, region: "west", channel: "web", cents: 1700 },
  { id: 6, region: "east", channel: "web", cents: 600 },
  { id: 7, region: "north", channel: "app", cents: 990 },
  { id: 8, region: "west", channel: "app", cents: 150 },
];

const byRegion: Record<string, number> = {};
const countByRegion: Record<string, number> = {};
const byChannel: Record<string, number> = {};
for (const order of orders) {
  byRegion[order.region] = (byRegion[order.region] ?? 0) + order.cents;
  countByRegion[order.region] = (countByRegion[order.region] ?? 0) + 1;
  byChannel[order.channel] = (byChannel[order.channel] ?? 0) + order.cents;
}

const regions: string[] = Object.keys(byRegion);
console.log("regions " + regions.join(",") + " n " + regions.length);

let grand = 0;
for (const [region, cents] of Object.entries(byRegion)) {
  const n = countByRegion[region];
  grand += cents;
  console.log("region " + region + " cents " + cents + " orders " + n + " avg " + (cents / n).toFixed(1));
}
console.log("grand " + grand);

let bestRegion = "";
let bestCents = -1;
for (const [region, cents] of Object.entries(byRegion)) {
  if (cents > bestCents) {
    bestCents = cents;
    bestRegion = region;
  }
}
console.log("best " + bestRegion + " " + bestCents);

const channels: string[] = Object.keys(byChannel);
for (const channel of channels) {
  console.log("channel " + channel + " " + byChannel[channel]);
}
console.log("channels " + channels.length + " entries " + Object.entries(byChannel).length);
console.log("east share " + ((byRegion["east"] / grand) * 100).toFixed(1) + "%");
