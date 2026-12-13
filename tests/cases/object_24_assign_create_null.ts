// Object.assign(Object.create(null), a, b) stored into a typed variable: a new object is built with that type (@noble/hashes' checkOpts)
type HashInfo = { oid?: Uint8Array };
type Opts2 = { dkLen?: number; asyncTick?: number };
function checkOpts<T1 extends {}, T2 extends {}>(defaults: T1, opts?: T2): T1 & T2 {
  const merged: T1 & T2 = Object.assign(Object.create(null), defaults, opts);
  return merged as T1 & T2;
}
const info = checkOpts({}, { oid: new Uint8Array([6, 9]) } as HashInfo);
console.log(info.oid?.length, info.oid?.[1]);
const none = checkOpts({}, {} as HashInfo);
console.log(none.oid === undefined);
const o = checkOpts({ dkLen: 32 } as Opts2, { asyncTick: 10 } as Opts2);
console.log(o.dkLen, o.asyncTick);
