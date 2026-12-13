// Tests simulated segmented text reading: each segment is awaited and concatenated, then count the words, lines and the longest line's content.
interface Segment {
  name: string;
  text: string;
}

function readSegment(segment: Segment, delay: number): Promise<string> {
  return new Promise<string>((resolve) => {
    setTimeout(() => resolve(segment.text), delay);
  });
}

function longestLine(lines: string[]): string {
  let best = "";
  for (const line of lines) {
    if (line.length > best.length) best = line;
  }
  return best;
}

async function aggregate(segments: Segment[]): Promise<void> {
  const shards: string[] = [];
  let readChars = 0;
  for (let i = 0; i < segments.length; i++) {
    const text = await readSegment(segments[i], i % 5);
    shards.push(text);
    readChars += text.length;
    const firstLine = text.split("\n")[0];
    console.log("读取分段", segments[i].name, "长度", text.length, "首行", firstLine);
  }
  const full = shards.join("\n");
  const lines = full.split("\n");
  let chars = 0;
  let nonSpace = 0;
  for (const line of lines) {
    chars += line.length;
    for (let i = 0; i < line.length; i++) {
      if (line.charAt(i) !== " ") nonSpace++;
    }
  }
  const longest = longestLine(lines);
  const blank = lines.filter((line) => line.length === 0).length;
  console.log("分段数", segments.length, "读取字符", readChars);
  console.log("合并字符", chars, "非空格字符", nonSpace);
  console.log("总行数", lines.length, "空行", blank, "平均行长", Math.floor(chars / lines.length));
  console.log("最长行", longest, "长度", longest.length);
}

async function mainReaderAggregate(): Promise<void> {
  const segments: Segment[] = [
    { name: "头段", text: "订单日报" },
    { name: "正文上", text: "A100 入账 300\nA200 出账 120" },
    { name: "正文下", text: "A300 入账 45\nA100 出账 15" },
    { name: "尾段", text: "合计 210" },
  ];
  await aggregate(segments);
  console.log("读取统计结束");
}

mainReaderAggregate();
