// Test alternation and optional parts: parse durations like "1h30m", "45s", "2d 4h" and convert them to seconds.
const unitSeconds = new Map<string, number>();
unitSeconds.set("d", 86400);
unitSeconds.set("h", 3600);
unitSeconds.set("m", 60);
unitSeconds.set("s", 1);

function parseDuration(s: string): number {
  if (!/^\s*(?:\d+(?:\.\d+)?\s*[dhms]\s*)+$/i.test(s)) {
    return -1;
  }
  let total = 0;
  const part = /(\d+(?:\.\d+)?)\s*([dhms])/gi;
  let m: RegExpExecArray | null;
  while ((m = part.exec(s))) {
    total += Number(m[1]) * (unitSeconds.get(m[2].toLowerCase()) ?? 0);
  }
  return total;
}

const inputs: string[] = ["1h30m", "45s", "2d 4h", "1.5h", "90", "h", "3M 20S", " 10m ", "1h30"];
for (const s of inputs) {
  console.log(`[${s}]`, parseDuration(s));
}

function format(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`.replace(/^0:0?/, "");
}
console.log(format(5400), format(45), format(600), format(3725), format(7));
console.log(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test("23:59"), /^(?:[01]\d|2[0-3]):[0-5]\d$/.test("24:00"), /^(?:[01]\d|2[0-3]):[0-5]\d$/.test("7:05"));
console.log("cat dog bird".replace(/cat|dog/g, (a) => (a === "cat" ? "dog" : "cat")), /^(?:yes|y|true|1)$/i.test("YES"), /gr[ae]y/.test("grey"));
