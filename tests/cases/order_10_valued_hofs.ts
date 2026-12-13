// Regression on evaluation order after built-in methods "fetch the value before spreading": the receiver, callback, reduce's initial value, and regex method arguments are each evaluated once in source order
const log: string[] = []
function t<T>(tag: string, v: T): T {
  log.push(tag)
  return v
}
let xs = [1, 2, 3]
function swap(): (x: number) => number {
  log.push("cb")
  xs = [10, 20]
  return (x) => x * 2
}
// The receiver is read first (the old xs), the callback is evaluated after (it replaces xs)
console.log(xs.map(swap()).join(","), xs.join(","))
let base = 1
function bump(): number {
  base += 100
  return base
}
function adder(): (a: number, x: number) => number {
  base *= 2
  return (a, x) => a + x
}
// The callback is evaluated first (base 2), the initial value after (102)
console.log([1, 2].reduce(adder(), bump()), base)
console.log(t("recv", [3, 4, 5]).filter(t("pred", (x: number) => x > 3)).reduce(t("red", (a: number, x: number) => a + x), t("init", 0)))
console.log(t("a", [1, 2]).some(t("b", (x: number) => x > 1)), t("c", [1, 2]).every(t("d", (x: number) => x > 1)), t("e", [5, 6]).findIndex(t("f", (x: number) => x === 6)))
console.log(t("g", ["", "a", "", "b"]).filter(Boolean).join("+"))
let s = "a-b-c"
function re(): RegExp {
  s = "x_y"
  return /-/g
}
// The receiver is read first ("a-b-c"), the regex after
console.log(s.replace(re(), t("rep", "+")), s)
console.log(t("s1", "k1=v1;k2=v2").split(t("re1", /;/)).map(t("m1", (p: string) => p.split("=")[1])).join(""))
console.log(t("s2", "abc123").search(t("re2", /\d/)), t("s3", "a1b22").match(t("re3", /\d+/g))?.length, [...t("s4", "a1b22").matchAll(t("re4", /\d+/g))].length)
console.log(log.join(" "))
Promise.resolve(1)
  .then(t("then1", (v: number) => v + 1), t("then2", undefined))
  .then(t("then3", (v: number) => { console.log("got", v); throw new Error("boom") }))
  .catch(t("catch", (e: unknown) => { console.log("caught", (e as Error).message) }))
  .finally(t("fin", () => { console.log("finally", log.slice(-5).join(" ")) }))
