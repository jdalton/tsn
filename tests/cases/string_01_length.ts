// Tests string.length: filter log lines by character count, total the characters, and find the longest line.
interface LengthStat {
  kept: number;
  totalChars: number;
  empty: number;
  longest: number;
  longestLine: string;
}

function statLines(lines: string[]): LengthStat {
  const st: LengthStat = { kept: 0, totalChars: 0, empty: 0, longest: 0, longestLine: "" };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const n = line.length;
    if (n === 0) {
      st.empty++;
      continue;
    }
    if (n > 48) {
      continue;
    }
    st.kept++;
    st.totalChars += n;
    if (n > st.longest) {
      st.longest = n;
      st.longestLine = line;
    }
  }
  return st;
}

function buildLines(count: number): string[] {
  const actions: string[] = ["login", "logout", "update", "purge"];
  const lines: string[] = [];
  const padding = "...............................";
  for (let i = 0; i < count; i++) {
    const user = "user" + ((i * 37) % 500);
    const action = actions[i % 4];
    const tail = padding.slice(0, i % 9);
    lines.push("[" + action + "] " + user + " " + tail);
    if (i % 13 === 0) {
      lines.push("");
    }
    if (i % 29 === 0) {
      lines.push("[" + action + "] " + user + " " + padding + " oversized tail");
    }
  }
  lines.push("中文日志行");
  return lines;
}

const lines = buildLines(60);
const st = statLines(lines);
const lengths: string[] = [];
for (let i = 0; i < lines.length; i++) {
  lengths.push(String(lines[i].length));
}
console.log("lines", lines.length, "kept", st.kept, "empty", st.empty);
console.log("totalChars", st.totalChars, "avg", st.totalChars / st.kept);
console.log("longest", st.longest, "line", st.longestLine);
console.log("lengths", lengths.join(","));
