// Click handler module: converts the click coordinates into a grid score, and marks whether the top-right hot zone was hit.
import type { ClickEvent, HandleResult } from "./events.ts";

function cellOf(value: number): number {
  return Math.floor(value / 10);
}

export function handleClick(event: ClickEvent): HandleResult {
  const cellX = cellOf(event.x);
  const cellY = cellOf(event.y);
  const inHotZone = cellX >= 5 && cellY >= 5;
  const points = (cellX + 1) * (cellY + 1) + (inHotZone ? 4 : 0);
  return {
    tag: "click@" + event.id,
    points: points,
    note: inHotZone ? "热区" : "普通",
  };
}
