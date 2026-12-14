function helper(n) {
  return n * 3 + 1;
}
module.exports = {
  compute(x) {
    return helper(x) + 10;
  },
  TAG: "cjs-ok",
};
