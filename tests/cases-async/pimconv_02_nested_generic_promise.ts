// pi rpc-mode.ts createDialogPromise<T>: a nested generic function returning Promise<T>, with a callback parameter returning T
type Resp = { cancelled: true } | { value: string } | { confirmed: boolean };

async function main(): Promise<void> {
  const pending = new Map<string, (r: Resp) => void>();
  let n = 0;
  function dialog<T>(defaultValue: T, abort: boolean, parse: (r: Resp) => T): Promise<T> {
    if (abort) return Promise.resolve(defaultValue);
    const id = "d" + n++;
    return new Promise((resolve) => {
      pending.set(id, (r: Resp) => {
        pending.delete(id);
        resolve(parse(r));
      });
    });
  }
  const ui = {
    select: (abort: boolean): Promise<string | undefined> =>
      dialog(undefined, abort, (r) => ("cancelled" in r && r.cancelled ? undefined : "value" in r ? r.value : undefined)),
    confirm: (abort: boolean): Promise<boolean> =>
      dialog(false, abort, (r) => ("confirmed" in r ? r.confirmed : false)),
  };
  const p1 = ui.select(false);
  const p2 = ui.confirm(false);
  const p3 = ui.confirm(true);
  pending.get("d0")!({ value: "picked" });
  pending.get("d1")!({ confirmed: true });
  const a: string | undefined = await p1;
  const b: boolean = await p2;
  const c: boolean = await p3;
  console.log(a, b, c, pending.size);
  const p4 = ui.select(false);
  pending.get("d2")!({ cancelled: true });
  const d = await p4;
  console.log(d === undefined, pending.size);
}
main();
