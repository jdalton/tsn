// libbug_03: an arr.map callback that returns void (only for side effects) used to generate invalid C (TSN_PUSH(ho, void, ...)).
// Now the result array is built as usual (each element is undefined, the length matches Node), but no values are put into it.
const xs = [1, 2, 3];
const seen: number[] = [];
xs.map((x) => { seen.push(x * 2); });
console.log(seen.join(","));

// A pattern with only side effects and an unwanted result (mitt's emit has exactly this shape)
xs.slice().map((x) => { seen.push(x + 100); });
console.log(seen.join(","));

// The result array's length matches Node (the elements are undefined; they are not read here)
const ys = xs.map((x) => { seen.push(x); });
console.log(ys.length, xs.length);

// After filter, the map callback also returns void
xs.filter((x) => x > 1).map((x) => { console.log("big", x); });
console.log("done");
