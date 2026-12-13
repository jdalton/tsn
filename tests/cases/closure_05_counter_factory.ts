// Test a counter factory: each counter has independent closure state, supporting increment/decrement, reading and reset.
interface Counter {
  inc: (by: number) => number;
  dec: (by: number) => number;
  read: () => number;
  reset: () => void;
}

function makeCounter(start: number): Counter {
  let value = start;
  return {
    inc: (by: number): number => {
      value += by;
      return value;
    },
    dec: (by: number): number => {
      value -= by;
      return value;
    },
    read: (): number => value,
    reset: (): void => {
      value = start;
    },
  };
}

const first = makeCounter(0);
const second = makeCounter(10);
const third = makeCounter(-5);
let checksum = 0;
let operations = 0;
for (let i = 1; i <= 8; i++) {
  checksum += first.inc(i);
  checksum += second.dec(i);
  checksum += third.inc(i * 2);
  operations += 3;
}
const beforeReset = first.read() + second.read() + third.read();
first.reset();
second.reset();
third.reset();
const afterReset = first.read() + second.read() + third.read();
for (let i = 1; i <= 4; i++) {
  first.inc(i);
  second.inc(i * 5);
}
console.log("checksum", checksum, "ops", operations);
console.log("before", beforeReset, "afterReset", afterReset);
console.log("final", first.read(), second.read(), third.read());
console.log("independent", first.read() !== second.read());
