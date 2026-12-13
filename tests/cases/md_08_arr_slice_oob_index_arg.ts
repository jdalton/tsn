// Array slice whose end (or start) is an index read past the end: undefined is the same as not passed
// (micromark-util-subtokenize: `childEvents.slice(breaks[index], breaks[index + 1])` on the last break).
const items = ["a", "b", "c", "d", "e"];
const breaks = [0, 2, 4];
let index = breaks.length;
while (index--) {
  const part = items.slice(breaks[index], breaks[index + 1]);
  console.log(index, part.join(","));
}
const nums = [10, 20, 30];
const starts = [1];
console.log(nums.slice(starts[3]).length, nums.slice(starts[0], starts[5]).join("|"));
