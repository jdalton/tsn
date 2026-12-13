// Tests export * forwarding: the barrel uses export * to forward math and units, and main imports all symbols only from the barrel.
import type { RoomEstimate } from "./barrel.ts";
import { TILES_PER_BOX, ceilDiv, estimateRoom } from "./barrel.ts";

interface RoomInput {
  name: string;
  widthMm: number;
  heightMm: number;
  tileSideMm: number;
}

const rooms: RoomInput[] = [
  { name: "客厅", widthMm: 4200, heightMm: 3600, tileSideMm: 600 },
  { name: "厨房", widthMm: 2700, heightMm: 1800, tileSideMm: 300 },
  { name: "卫生间", widthMm: 2100, heightMm: 1500, tileSideMm: 300 },
  { name: "阳台", widthMm: 3600, heightMm: 1200, tileSideMm: 400 },
];

function formatCents(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const fen = cents % 100;
  const fenText = fen < 10 ? "0" + fen : "" + fen;
  return yuan + "." + fenText;
}

const estimates: RoomEstimate[] = [];
for (const room of rooms) {
  estimates.push(estimateRoom(room.name, room.widthMm, room.heightMm, room.tileSideMm));
}

let totalTiles = 0;
let totalBoxes = 0;
let totalCost = 0;

for (const estimate of estimates) {
  console.log(
    estimate.name +
      " 面积 " +
      estimate.areaText +
      " m2 周长 " +
      estimate.perimeterMm +
      " mm 片数 " +
      estimate.tiles +
      " 箱数 " +
      estimate.boxes +
      " 费用 " +
      formatCents(estimate.costCents),
  );
  totalTiles += estimate.tiles;
  totalBoxes += estimate.boxes;
  totalCost += estimate.costCents;
}

console.log("----------");
console.log("房间数 " + estimates.length + "，每箱 " + TILES_PER_BOX + " 片");
console.log("总片数 " + totalTiles + "，总箱数 " + totalBoxes);
console.log("材料费合计 " + formatCents(totalCost));

const avgBoxes = ceilDiv(totalBoxes, estimates.length);
console.log("平均每间箱数 " + avgBoxes);
console.log("按箱均摊成本 " + formatCents(Math.floor(totalCost / totalBoxes)));
console.log("余料片数 " + (totalBoxes * TILES_PER_BOX - totalTiles));
