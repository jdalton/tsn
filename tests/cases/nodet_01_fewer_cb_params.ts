// A callback the caller types with fewer parameters than the closure really takes: the missing one must arrive as undefined.
class Failure { msg: string; constructor(msg: string) { this.msg = msg; } }
type Done = (err?: Failure | null) => void;
function runTask(task: (done: Done) => void): void {
  task((err) => { console.log(err == null ? "done ok" : "done with " + err.msg); });
}
function noisy(a: number, b: number, c: number, d: number): number { return a * 1000003 + b * 7 + c + d; }
console.log(noisy(1, 2, 3, 4));
runTask((done: () => void) => { done(); });
const plain: (cb: () => void) => void = (cb) => cb();
plain((err?: Failure) => { console.log(err === undefined ? "plain ok" : "plain bad"); });
