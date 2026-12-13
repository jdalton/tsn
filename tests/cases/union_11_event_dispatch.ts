// Tests event dispatch: use a type field to distinguish click/key/scroll events and accumulate statistics.
interface ClickEvent {
  type: "click";
  x: number;
  y: number;
}

interface KeyEvent {
  type: "key";
  code: string;
  repeat: boolean;
}

interface ScrollEvent {
  type: "scroll";
  delta: number;
}

type UiEvent = ClickEvent | KeyEvent | ScrollEvent;

function weight(event: UiEvent): number {
  switch (event.type) {
    case "click":
      return event.x + event.y;
    case "key":
      return event.repeat ? 2 : 1;
    case "scroll":
      return Math.abs(event.delta);
    default: {
      const _x: never = event;
      return _x;
    }
  }
}

const events: UiEvent[] = [
  { type: "click", x: 10, y: 4 },
  { type: "key", code: "Enter", repeat: false },
  { type: "scroll", delta: -30 },
  { type: "click", x: 3, y: 9 },
  { type: "key", code: "Tab", repeat: true },
  { type: "scroll", delta: 55 },
  { type: "key", code: "Escape", repeat: false },
  { type: "click", x: 0, y: 0 },
  { type: "scroll", delta: -12 },
  { type: "click", x: 7, y: 1 },
  { type: "key", code: "Enter", repeat: true },
];

let clicks = 0;
let keys = 0;
let scrolls = 0;
let repeats = 0;
let netScroll = 0;
let totalWeight = 0;
for (const event of events) {
  switch (event.type) {
    case "click":
      clicks++;
      break;
    case "key":
      keys++;
      if (event.repeat) repeats++;
      break;
    case "scroll":
      scrolls++;
      netScroll += event.delta;
      break;
  }
  totalWeight += weight(event);
}
console.log("events", events.length, "clicks", clicks, "keys", keys, "scrolls", scrolls);
console.log("repeats", repeats, "netScroll", netScroll, "totalWeight", totalWeight);
console.log("clicks-most", clicks > keys && clicks > scrolls, "has-scroll", scrolls > 0);
