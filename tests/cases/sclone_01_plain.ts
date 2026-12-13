// structuredClone of plain data (pi-tui's undo-stack.ts / editor.ts snapshot their editor state this way)
interface EditorState { lines: string[]; cursorLine: number; cursorCol: number; meta?: { tag: string } }
class UndoStack<S> {
  private stack: S[] = [];
  push(state: S): void { this.stack.push(structuredClone(state)); }
  pop(): S | undefined { return this.stack.pop(); }
  get length(): number { return this.stack.length; }
}
const st: EditorState = { lines: ["hello", "world"], cursorLine: 1, cursorCol: 3, meta: { tag: "x" } };
const u = new UndoStack<EditorState>();
u.push(st);
st.lines.push("!");
st.cursorCol = 9;
st.meta!.tag = "y";
const back = u.pop()!;
console.log(JSON.stringify(back), JSON.stringify(st), u.length);
console.log(back.lines === st.lines, back.lines.length);
const nested = structuredClone({ a: [1, 2, [3, 4]], b: null, c: "s", d: true });
console.log(JSON.stringify(nested));
const arr = structuredClone([{ x: 1 }, { x: 2 }]);
arr[0].x = 5;
console.log(arr.map((e) => e.x).join(","));
const e = structuredClone(new RangeError("bad"));
console.log(e instanceof RangeError, e.message);
