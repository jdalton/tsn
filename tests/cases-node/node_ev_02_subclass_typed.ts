// Testing events: subclass EventEmitter<event table> with an event table (pi's StdinBuffer style), this.emit, listeners typed by event name.
import { EventEmitter } from "events";

type BufEventMap = {
  data: [string];
  paste: [string];
  size: [number, boolean];
};

class LineBuffer extends EventEmitter<BufEventMap> {
  private buffer: string = "";
  private count = 0;
  private readonly sep: string;
  constructor(sep: string = "\n") {
    super();
    this.sep = sep;
  }
  process(chunk: string): void {
    this.buffer += chunk;
    for (;;) {
      const i = this.buffer.indexOf(this.sep);
      if (i < 0) break;
      const line = this.buffer.slice(0, i);
      this.buffer = this.buffer.slice(i + this.sep.length);
      this.count++;
      if (line.startsWith("[paste]")) this.emit("paste", line.slice(7));
      else this.emit("data", line);
    }
    this.emit("size", this.buffer.length, this.buffer.length === 0);
  }
  flush(): string[] {
    const rest = this.buffer;
    this.buffer = "";
    if (rest.length > 0) this.emit("data", rest);
    return rest.length > 0 ? [rest] : [];
  }
  destroy(): void {
    this.removeAllListeners();
  }
}

const lb = new LineBuffer();
const lines: string[] = [];
lb.on("data", (sequence) => {
  lines.push("d:" + sequence + "(" + sequence.length + ")");
});
lb.on("paste", (content) => lines.push("p:" + content.toUpperCase()));
lb.on("size", (n, empty) => {
  lines.push("s:" + n + (empty ? "!" : "?"));
});
lb.process("hel");
lb.process("lo\nwor");
lb.process("ld\n[paste]abc\ntail");
console.log(lb.flush().length, lines.join(" "));
console.log(lb instanceof EventEmitter, lb.listenerCount("data"), lb.listenerCount("paste"), lb.listenerCount("size"));
lb.destroy();
lb.process("x\n");
console.log(lines.length, lb.listenerCount("data"), lb.eventNames().length);
const semi = new LineBuffer(";");
semi.once("data", (s) => console.log("first only:", s));
semi.process("a;b;c;");
