// Tests repeat: generate report separators, indentation, and a text histogram, and total the generated characters.
interface Bar {
  label: string;
  value: number;
}

const bars: Bar[] = [
  { label: "cpu", value: 7 },
  { label: "mem", value: 12 },
  { label: "disk", value: 4 },
  { label: "net", value: 0 },
  { label: "io", value: 9 },
];

const sep = "-".repeat(24);
const title = "usage".repeat(3);
let generated = sep.length + title.length;
let peak = 0;
for (let i = 0; i < bars.length; i++) {
  if (bars[i].value > peak) {
    peak = bars[i].value;
  }
}
const lines: string[] = [];
for (let i = 0; i < bars.length; i++) {
  const b = bars[i];
  const bar = "#".repeat(b.value) + ".".repeat(peak - b.value);
  const indent = " ".repeat(i);
  const line = indent + b.label + " " + bar + " " + b.value;
  generated += line.length;
  lines.push(line);
}
const footer = "=".repeat(12) + " done " + "=".repeat(12);
generated += footer.length;
const indentTotal = "  ".repeat(5).length;
console.log(sep);
console.log(title, title.length);
for (let i = 0; i < lines.length; i++) {
  console.log(lines[i]);
}
console.log(footer);
console.log("peak", peak, "generated", generated, "indent", indentTotal);
console.log("empty", "x".repeat(0) === "", "once", "ab".repeat(1), "large", "ab".repeat(4).length);
