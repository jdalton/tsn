// The read-only variant of convtab_04: the options object is never written, so the snapshot copy (clsbag.rs) is indistinguishable.
class Res {
  status: number = 200;
  statusText: string = "OK";
}
interface Init {
  status?: number;
  statusText?: string;
}
function describe(init: Init): string {
  return String(init.status) + " " + String(init.statusText);
}
console.log(describe({ status: 1 }));
const r = new Res();
console.log(describe(r));
r.status = 404;
console.log(describe(r));
