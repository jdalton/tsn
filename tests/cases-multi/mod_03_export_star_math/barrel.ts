// Tiling prep facade module: uses export * to re-export the math and conversion modules entirely, and composes a single room's material result.
import { rectArea, rectPerimeter } from "./math.ts";
import { boxesForTiles, costForBoxes, mm2ToM2Text, tilesForRoom } from "./units.ts";

export * from "./math.ts";
export * from "./units.ts";

export interface RoomEstimate {
  name: string;
  areaText: string;
  perimeterMm: number;
  tiles: number;
  boxes: number;
  costCents: number;
}

export function estimateRoom(name: string, widthMm: number, heightMm: number, tileSideMm: number): RoomEstimate {
  const area = rectArea(widthMm, heightMm);
  const tiles = tilesForRoom(area, tileSideMm * tileSideMm);
  const boxes = boxesForTiles(tiles);
  return {
    name,
    areaText: mm2ToM2Text(area),
    perimeterMm: rectPerimeter(widthMm, heightMm),
    tiles,
    boxes,
    costCents: costForBoxes(boxes),
  };
}
