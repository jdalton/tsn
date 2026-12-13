// Object(o) without new on an object is o itself (typebox 1.3.27 value/delta/edit.ts: `const Update = Object({ … })`).
interface Box { type: string; path: string }
const lit = { type: "update", path: "/a" };
const Update: Box = Object({ type: "update", path: "/x" });
console.log(Update.type, Update.path, JSON.stringify(Update));
const same: Box = Object(lit);
console.log(same === lit, Object(lit) === lit);
const arr = [1, 2, 3];
console.log(Object(arr) === arr, (Object(arr) as number[]).length);
const m = new Map([["k", 1]]);
console.log(Object(m) === m);
