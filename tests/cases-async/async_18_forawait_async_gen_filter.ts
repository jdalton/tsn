// Tests filtering and mapping in an async generator: internally await a small delay to process one by one, and for await collects the ids and grades that pass the filter.
interface RawRecord18 {
  id: string;
  score: number;
  active: boolean;
}

interface FilterStats18 {
  seen: number;
  kept: number;
}

function pause18(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function gradeOf18(score: number): string {
  if (score >= 90) {
    return "A";
  }
  if (score >= 75) {
    return "B";
  }
  if (score >= 60) {
    return "C";
  }
  return "D";
}

async function* passOnly18(records: RawRecord18[], stats: FilterStats18): AsyncGenerator<string, void, void> {
  for (const record of records) {
    stats.seen++;
    await pause18(record.score % 2);
    if (!record.active) {
      continue;
    }
    if (record.score < 60) {
      continue;
    }
    stats.kept++;
    yield record.id + "/" + gradeOf18(record.score);
  }
}

async function main18(): Promise<void> {
  const records: RawRecord18[] = [
    { id: "R-01", score: 92, active: true },
    { id: "R-02", score: 48, active: true },
    { id: "R-03", score: 77, active: false },
    { id: "R-04", score: 65, active: true },
    { id: "R-05", score: 88, active: true },
    { id: "R-06", score: 59, active: true },
    { id: "R-07", score: 100, active: false },
    { id: "R-08", score: 71, active: true },
  ];
  const stats: FilterStats18 = { seen: 0, kept: 0 };
  const picked: string[] = [];
  for await (const label of passOnly18(records, stats)) {
    picked.push(label);
    console.log("收集", label, "第" + picked.length + "个");
  }
  console.log("结果", picked.join(","));
  console.log("扫描", stats.seen, "保留", stats.kept, "丢弃", stats.seen - stats.kept);
  console.log("通过率", Math.floor((stats.kept * 100) / stats.seen) + "%");
}

main18();
