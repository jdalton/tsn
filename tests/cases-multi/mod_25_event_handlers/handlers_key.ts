// Key handler module: gives a base score by key code; repeated keys count only half, and function keys have their own fixed scores.
import type { HandleResult, KeyEvent } from "./events.ts";

export function handleKey(event: KeyEvent): HandleResult {
  let base = 2;
  if (event.code === "Enter") {
    base = 5;
  } else if (event.code === "Escape") {
    base = 3;
  } else if (event.code.length === 1) {
    base = 1;
  }
  const points = event.repeat ? Math.floor(base / 2) : base;
  return {
    tag: "key:" + event.code,
    points: points,
    note: event.repeat ? "重复" : "首次",
  };
}
