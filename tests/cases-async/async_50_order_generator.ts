// Tests for await consuming an async generator: the await order inside the generator and the consumer's prints interleave.
interface GenBatch {
  id: string;
  units: number;
}

let genSeq = 0;
const genTrail: string[] = [];

function genMark(text: string): void {
  genSeq++;
  genTrail.push(genSeq + " " + text);
  console.log("步骤 " + genSeq + " " + text);
}

function genWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// The generator awaits once before yielding each item, so the consumer can observe the suspension point.
async function* batchGenerator(items: GenBatch[]): AsyncGenerator<number> {
  for (const item of items) {
    genMark("生成器准备 " + item.id);
    await genWait(0);
    genMark("生成器 await 返回 " + item.id);
    const amount = item.units * 11;
    genMark("生成器产出 " + item.id + " 金额 " + amount);
    yield amount;
  }
  genMark("生成器结束");
}

async function runGeneratorConsume(): Promise<void> {
  genMark("消费端开始");
  const items: GenBatch[] = [
    { id: "B1", units: 2 },
    { id: "B2", units: 4 },
    { id: "B3", units: 1 },
  ];
  let total = 0;
  let count = 0;

  for await (const amount of batchGenerator(items)) {
    count++;
    total += amount;
    genMark("消费端收到第 " + count + " 笔 " + amount + " 累计 " + total);
  }

  genMark("消费端结束");
  console.log("批次数", count, "合计", total, "步骤总数", genSeq);
  console.log("平均金额", Math.floor(total / count));
  console.log("顺序", genTrail.join(">"));
}

runGeneratorConsume();
