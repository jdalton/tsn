// Test getter/setter: Celsius/Fahrenheit conversion on a temperature object, out-of-range clamping and write counting.
class Temperature {
  private celsiusValue: number;
  private writes: number;

  constructor(celsius: number) {
    this.celsiusValue = this.clamp(celsius);
    this.writes = 0;
  }

  private clamp(v: number): number {
    if (v !== v) return 0;
    if (v < -273.15) return -273.15;
    if (v > 1000) return 1000;
    return Math.round(v * 100) / 100;
  }

  get celsius(): number {
    return this.celsiusValue;
  }

  set celsius(v: number) {
    this.celsiusValue = this.clamp(v);
    this.writes += 1;
  }

  get fahrenheit(): number {
    return Math.round((this.celsiusValue * 9 / 5 + 32) * 100) / 100;
  }

  set fahrenheit(v: number) {
    this.celsius = ((v - 32) * 5) / 9;
  }

  get kelvin(): number {
    return Math.round((this.celsiusValue + 273.15) * 100) / 100;
  }

  get writeCount(): number {
    return this.writes;
  }

  label(): string {
    return "C=" + this.celsius + " F=" + this.fahrenheit + " K=" + this.kelvin;
  }
}

const sensors: Temperature[] = [new Temperature(20), new Temperature(-40), new Temperature(120)];
let sumC = 0;
let maxF = -1000;
for (let i = 0; i < 15; i++) {
  const t = sensors[i % sensors.length];
  if (i % 3 === 0) t.celsius = -300 + i * 37;
  else if (i % 3 === 1) t.fahrenheit = 30 + i * 11;
  else t.celsius = 900 + i * 25;
  if (t.fahrenheit > maxF) maxF = t.fahrenheit;
}
for (const t of sensors) {
  sumC += t.celsius;
  console.log(t.label(), "writes", t.writeCount);
}
console.log("sensors", sensors.length, "sumC", Math.round(sumC * 100) / 100, "maxF", maxF);
console.log("invalid", new Temperature(-500).celsius, new Temperature(5000).celsius);
