// A nullable callback with an optional second parameter, cast to a one-parameter function and called through a parameter
// (the ws permessage-deflate pattern): the missing `data` must arrive as undefined.
class Failure { msg: string; constructor(msg: string) { this.msg = msg; } }
class State {
  callback: ((err: Failure | null, data?: string) => void) | null = null;
}
function noisy(a: string, b: string, c: string): number { return a.length + b.length + c.length; }
function fail(st: State, err: Failure): void {
  (st.callback as (err: Failure | null) => void)(err);
}
const st = new State();
st.callback = (err, data) => { console.log(err ? err.msg : "no error", data === undefined ? "no data" : "data " + data.length); };
console.log(noisy("abc", "defgh", "ij"));
fail(st, new Failure("boom"));
st.callback(null, "payload");
