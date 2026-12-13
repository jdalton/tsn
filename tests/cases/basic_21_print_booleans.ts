// Test printing booleans, and the judgment results from comparison and logical combinations.
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function describe(a: boolean, b: boolean): string {
  return `and=${a && b} or=${a || b} notA=${!a} notB=${!b}`;
}

let leap = 0;
let common = 0;
for (let y = 1900; y <= 2100; y++) {
  const flag = isLeapYear(y);
  if (flag) {
    leap++;
  } else {
    common++;
  }
  if (y % 25 === 0) {
    console.log(y, flag);
  }
}
console.log("leap", leap, "common", common);

console.log("combine", describe(1 < 2, 2 < 1));
console.log("compare", 3 >= 3, 3 <= 2, 3 !== 3, 3 === 3);
console.log("bool", true, false, !true, !false);
