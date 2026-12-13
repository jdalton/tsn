// an unsettled top-level await: the loop runs dry, exit code 13 (Node's 'unsettled top-level await')
export {};
console.log("waits forever");
await new Promise(() => {});
console.log("never");
