// A class instance passed where an all-optional object type is expected, and that object type is also built from literals (so it is a
// struct): clsbag.rs copies a snapshot of the instance. JS passes the same object, so a write through the parameter is seen on the
// instance. The copy is legal only when the options object's fields are never written (codegen/convtab.rs, ClsToOptBag cell).
class Res {
  status: number = 200;
  statusText: string = "OK";
}
interface Init {
  status?: number;
  statusText?: string;
}
function bump(init: Init): number {
  init.status = (init.status ?? 0) + 1;
  return init.status;
}
console.log(bump({ status: 1 }));
const r = new Res();
console.log(bump(r), r.status, r.statusText);
