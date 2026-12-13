// expect-error: error[TSN2017]: function ident is only declared without a body (declare): calling it is not supported yet
declare function ident<T>(x: T): T;
declare function plain(x: number): number;
console.log("start");
try { console.log(ident(1)); } catch (e) { console.log("caught"); }
