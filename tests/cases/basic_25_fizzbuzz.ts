// Test a FizzBuzz variant with branching and string concatenation, counting each kind of result.
let fizz = 0;
let buzz = 0;
let both = 0;
let plain = 0;
let output = "";
for (let i = 1; i <= 100; i++) {
  let word = "";
  if (i % 3 === 0) {
    word += "Fizz";
  }
  if (i % 5 === 0) {
    word += "Buzz";
  }
  if (word === "") {
    word = String(i);
    plain++;
  } else if (i % 15 === 0) {
    both++;
  } else if (i % 3 === 0) {
    fizz++;
  } else {
    buzz++;
  }
  output += word + " ";
  if (i % 20 === 0) {
    console.log(output.trim());
    output = "";
  }
}
console.log("counts", fizz, buzz, both, plain);
console.log("total", fizz + buzz + both + plain);
