// A class instance used as an all-optional options object (clsbag.rs cls_to_optbag copies a snapshot): a write through the options
// object must be visible on the instance, as in JS (same object).
class Res {
  status: number = 200;
  statusText: string = "OK";
}
interface Init {
  status?: number;
  statusText?: string;
}
function bump(init: Init): void {
  init.status = (init.status ?? 0) + 1;
}
const r = new Res();
bump(r);
console.log(r.status, r.statusText);
const i: Init = r;
i.statusText = "changed";
console.log(r.statusText, i === (r as Init));
