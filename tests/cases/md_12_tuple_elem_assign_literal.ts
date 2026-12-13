// Replacing a tuple element of an event list with a fresh object literal (micromark's setext-underline.ts
// `events[content][1] = heading`, Event = ['enter' | 'exit', Token, TokenizeContext]).
interface Point { line: number; column: number; offset: number }
interface Token { type: string; start: Point; end: Point; _open?: boolean | undefined }
interface Ctx { name: string; now(): Point; sliceSerialize(t: Token): string }
type Event = ["enter" | "exit", Token, Ctx];
const ctx: Ctx = { name: "c", now: () => p(9), sliceSerialize: (t) => t.type };
function p(o: number): Point { return { line: 1, column: o + 1, offset: o }; }
const events: Event[] = [["enter", { type: "content", start: p(0), end: p(3) }, ctx], ["exit", { type: "content", start: p(0), end: p(3) }, ctx]];
function push<T>(list: T[], items: T[]): T[] { if (list.length > 0) { list.splice(list.length, 0, ...items); return list; } return items; }
function resolve(events: Event[], context: Ctx): Event[] {
const content = 0;
const heading = { type: "setextHeading", start: { ...events[content][1].start }, end: { ...events[events.length - 1][1].end } };
events[content + 1][1].type = "renamed";
events[content][1] = heading;
push(events, [["exit", heading, context]]);
return events;
}
resolve(events, ctx);
for (const e of events) console.log(e[0], e[1].type, e[1].start.offset, e[1].end.offset, e[2].name);
