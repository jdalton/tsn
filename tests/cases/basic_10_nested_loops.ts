// Test nested for loops: multiplication-table sums, triangular patterns, and coordinate accumulation.
function multiplicationSum(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n; j++) {
      sum += i * j;
    }
  }
  return sum;
}

console.log("mult", multiplicationSum(10), multiplicationSum(30));

let triangle = 0;
for (let row = 1; row <= 20; row++) {
  for (let col = 1; col <= row; col++) {
    if (col % 2 === 0) {
      triangle += row - col;
    } else {
      triangle += row + col;
    }
  }
}
console.log("triangle", triangle);

for (let i = 1; i <= 5; i++) {
  let line = "";
  for (let j = 1; j <= 5; j++) {
    line += i <= j ? "*" : ".";
  }
  console.log(line);
}

let pairs = 0;
for (let x = 0; x < 10; x++) {
  for (let y = 0; y < 10; y++) {
    if ((x + y) % 3 === 0) {
      pairs++;
    }
  }
}
console.log("pairs", pairs);
