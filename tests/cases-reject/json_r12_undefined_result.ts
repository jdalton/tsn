// expect-error: error[TSN2033]: the result of JSON.stringify here is always undefined (undefined or a function was passed in), but it is used as a string: not supported yet
const s: string = JSON.stringify(undefined);
console.log(s.length);
