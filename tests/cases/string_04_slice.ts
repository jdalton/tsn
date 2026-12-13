// Tests slice: slice the date and time-of-day out of an ISO timestamp, and accumulate minutes by day.
interface Stamp {
  day: string;
  hour: string;
  minute: string;
  second: string;
}

function parseStamp(ts: string): Stamp {
  return {
    day: ts.slice(0, 10),
    hour: ts.slice(11, 13),
    minute: ts.slice(14, 16),
    second: ts.slice(-2),
  };
}

const stamps: string[] = [
  "2024-05-06T09:15:30",
  "2024-05-06T10:02:05",
  "2024-05-06T23:59:59",
  "2024-05-07T00:00:01",
  "2024-05-07T08:30:45",
  "2024-05-07T18:05:10",
  "2024-05-08T12:34:56",
  "2024-05-08T12:35:00",
];

const dayTotals: number[] = [];
const days: string[] = [];
const normalized: string[] = [];
for (let i = 0; i < stamps.length; i++) {
  const s = parseStamp(stamps[i]);
  const minutes = Number(s.hour) * 60 + Number(s.minute);
  let idx = days.indexOf(s.day);
  if (idx < 0) {
    days.push(s.day);
    dayTotals.push(0);
    idx = days.length - 1;
  }
  dayTotals[idx] += minutes;
  normalized.push(s.day + " " + s.hour + ":" + s.minute + ":" + s.second);
}
console.log("stamps", stamps.length, "days", days.length);
console.log("normalized", normalized.join(";"));
for (let i = 0; i < days.length; i++) {
  console.log("day", days[i], "minutes", dayTotals[i]);
}
console.log("head", stamps[0].slice(0, 7), "tail", stamps[0].slice(11), "empty", stamps[0].slice(50));
console.log("negative", stamps[0].slice(-8, -3), "cross", stamps[0].slice(5, 2));
