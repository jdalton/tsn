export {};
// a rejection with a non-Error reason
setTimeout(() => console.log("never"), 10);
Promise.reject("plain reason");
console.log("sync end");
