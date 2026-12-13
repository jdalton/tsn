export {};
// throwing a value that is not an Error: Node reports it through its module job
console.log("start");
const code: number = 42;
if (code > 0) throw code;
