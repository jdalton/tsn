// Scroll handler module: scores by scroll direction and distance, and additionally marks fast scrolling when the threshold is exceeded.
import type { HandleResult, ScrollEvent } from "./events.ts";

function directionOf(delta: number): string {
  return delta < 0 ? "向上" : "向下";
}

function speedOf(fast: boolean): string {
  return fast ? "快速" : "常速";
}

export function handleScroll(event: ScrollEvent): HandleResult {
  const distance = Math.abs(event.delta);
  const fast = distance >= 40;
  const points = Math.floor(distance / 10) + (fast ? 5 : 0);
  return {
    tag: "scroll:" + event.id,
    points: points,
    note: directionOf(event.delta) + "/" + speedOf(fast),
  };
}
