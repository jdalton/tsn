// Tests finally in an async generator: a mid-stream break in for await triggers return(), printing the start/finish order of cleanup and counting the cleanups.
interface Chunk19 {
  index: number;
  size: number;
}

let cleanups19 = 0;

function pause19(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function* chunkSource19(count: number): AsyncGenerator<Chunk19, void, void> {
  console.log("生成器-打开");
  try {
    for (let i = 0; i < count; i++) {
      await pause19(0);
      yield { index: i, size: 2 + (i % 2) * 3 };
    }
    console.log("生成器-正常结束");
  } finally {
    cleanups19++;
    console.log("生成器-清理开始 第" + cleanups19 + "次");
    await pause19(0);
    console.log("生成器-清理完成 第" + cleanups19 + "次");
  }
}

async function consume19(count: number, limit: number): Promise<number> {
  let handled = 0;
  for await (const chunk of chunkSource19(count)) {
    handled++;
    console.log("消费 块" + chunk.index, "大小", chunk.size);
    if (limit > 0 && handled >= limit) {
      console.log("达到上限", limit, "准备 break");
      break;
    }
  }
  console.log("消费结束 已处理", handled, "清理次数", cleanups19);
  return handled;
}

async function main19(): Promise<void> {
  console.log("第一轮 提前结束");
  const first = await consume19(5, 2);
  console.log("第一轮结果", first);

  console.log("第二轮 完整消费");
  const second = await consume19(3, 0);
  console.log("第二轮结果", second);

  console.log("总清理次数", cleanups19, "两轮共处理", first + second);
}

main19();
