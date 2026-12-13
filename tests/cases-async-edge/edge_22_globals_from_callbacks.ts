// Edge case: assigning newly-created objects to module top-level variables inside timer and then callbacks (and the functions they call): those objects must still exist after the callbacks finish.
interface Row22 { id: number; tags: string[] }
let latest22: Row22[] = [];
let lastTags22: string[] = [];
const seen22: Row22[][] = [];
function wait22(ms: number): Promise<void> { return new Promise<void>((r) => { setTimeout(r, ms); }); }
function noise22(): number { const junk: number[] = [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]; return junk.length; }
Promise.resolve(3).then((n) => {
  latest22 = [{ id: n, tags: ["a", "b"] }, { id: n + 1, tags: [] }];
  lastTags22 = ["from", "then"];
});
setTimeout(() => {
  noise22();
  seen22.push(latest22);
  latest22 = [{ id: 9, tags: ["timer"] }];
}, 1);
async function main22(): Promise<void> {
  await wait22(5);
  noise22();
  console.log(latest22.length, latest22[0].id, latest22[0].tags.join("+"), lastTags22.join(" "), seen22[0].length, seen22[0][0].tags.join("+"));
}
main22();

let board22: number[] = [];
function refresh22(n: number): void {
  board22 = [n, n + 1, n + 2];
}
setTimeout(() => {
  refresh22(5);
}, 2);
setTimeout(() => {
  noise22();
  console.log(board22.join(","));
}, 20);
