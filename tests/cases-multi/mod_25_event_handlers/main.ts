// Tests cross-file event dispatch: events defines the union type, the three handler modules each implement one kind of event, and main dispatches and counts.
import type { HandleResult, UiEvent } from "./events.ts";
import { handleClick } from "./handlers_click.ts";
import { handleKey } from "./handlers_key.ts";
import { handleScroll } from "./handlers_scroll.ts";

function route(event: UiEvent): HandleResult {
  switch (event.kind) {
    case "click":
      return handleClick(event);
    case "key":
      return handleKey(event);
    case "scroll":
      return handleScroll(event);
    default: {
      const _never: never = event;
      return { tag: "never", points: 0, note: String(_never) };
    }
  }
}

const events: UiEvent[] = [
  { kind: "click", id: "c1", x: 12, y: 34 },
  { kind: "key", id: "k1", code: "Enter", repeat: false },
  { kind: "scroll", id: "s1", delta: -55 },
  { kind: "click", id: "c2", x: 63, y: 72 },
  { kind: "key", id: "k2", code: "a", repeat: true },
  { kind: "scroll", id: "s2", delta: 18 },
  { kind: "key", id: "k3", code: "Escape", repeat: false },
  { kind: "click", id: "c3", x: 0, y: 5 },
  { kind: "scroll", id: "s3", delta: 120 },
  { kind: "key", id: "k4", code: "Enter", repeat: true },
  { kind: "click", id: "c4", x: 47, y: 51 },
  { kind: "scroll", id: "s4", delta: -7 },
];

let clicks = 0;
let keys = 0;
let scrolls = 0;
let repeats = 0;
let netScroll = 0;
let totalPoints = 0;
let bestTag = "";
let bestPoints = -1;

for (const event of events) {
  const result = route(event);
  if (event.kind === "click") {
    clicks += 1;
  } else if (event.kind === "key") {
    keys += 1;
    if (event.repeat) repeats += 1;
  } else {
    scrolls += 1;
    netScroll += event.delta;
  }
  totalPoints += result.points;
  if (result.points > bestPoints) {
    bestPoints = result.points;
    bestTag = result.tag;
  }
  console.log(result.tag + " +" + result.points + " " + result.note);
}

console.log("==== 事件统计 ====");
console.log(
  "事件 " + events.length + " 点击 " + clicks + " 按键 " + keys +
    " 滚动 " + scrolls,
);
console.log("总分 " + totalPoints + " 重复键 " + repeats + " 滚动净距 " + netScroll);
console.log("最高分 " + bestPoints + " 来自 " + bestTag);
console.log("点击占比 " + Math.floor((clicks * 100) / events.length) + "%");
console.log("平均分 " + Math.floor(totalPoints / events.length));
console.log("有无高分 " + (bestPoints >= 20));
console.log("净滚动方向 " + (netScroll < 0 ? "向上" : "向下"));
