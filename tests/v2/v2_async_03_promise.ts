export {};
// Promise semantics: resolution order, then chaining, thenable adoption, finally pass-through, executor errors
const log: string[] = [];
const p1 = new Promise<number>((resolve, reject) => {
  log.push("executor");
  resolve(1);
  resolve(2);
  reject(new Error("ignored"));
});
p1.then((v) => { log.push("p1 " + v); return v * 10; })
  .then((v) => { log.push("chained " + v); throw new Error("in then"); })
  .then(() => log.push("skipped"))
  .catch((e: any) => { log.push("catch " + e.message); return "recovered"; })
  .finally(() => { log.push("finally (no args)"); return "ignored"; })
  .then((v) => log.push("after finally " + v));
const resolvedWithPromise = new Promise((res) => res(Promise.resolve("inner")));
resolvedWithPromise.then((v) => log.push("adopted " + v));
Promise.resolve("direct").then((v) => log.push("direct " + v));
const executorThrows = new Promise(() => { throw new TypeError("executor threw"); });
executorThrows.catch((e: any) => log.push("executor error " + e.name + " " + e.message));
Promise.reject(new Error("r")).finally(() => log.push("finally on rejection")).catch((e: any) => log.push("still rejected " + e.message));
const same = Promise.resolve(5);
console.log(Promise.resolve(same) === same, typeof same.then);
let selfP: Promise<unknown>;
selfP = new Promise((res) => setTimeout(() => res(selfP), 0));
selfP.catch((e: any) => console.log("cycle:", e.name, e.message));
try {
  const notFn: any = 1;
  new Promise(notFn);
} catch (e: any) {
  console.log(e.message);
}
setTimeout(() => console.log(log.join("\n")), 1);
