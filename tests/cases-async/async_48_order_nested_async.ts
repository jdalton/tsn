// Tests the enter/exit order of three-level nested async calls: each level awaits, and the output expands and unwinds like a call stack.
let nestSeq = 0;
const nestTrail: string[] = [];

function nestMark(text: string): void {
  nestSeq++;
  nestTrail.push(nestSeq + " " + text);
  console.log("步骤 " + nestSeq + " " + text);
}

function nestWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function thirdLayer(orderId: string): Promise<number> {
  nestMark("第 3 层进入 " + orderId);
  await nestWait(0);
  nestMark("第 3 层 await 返回 " + orderId);
  const value = orderId.length * 3;
  nestMark("第 3 层返回 " + value);
  return value;
}

async function secondLayer(orderId: string): Promise<number> {
  nestMark("第 2 层进入 " + orderId);
  await nestWait(0);
  nestMark("第 2 层 await 返回 " + orderId);
  nestMark("第 2 层调用第 3 层");
  const inner = await thirdLayer(orderId);
  nestMark("第 2 层拿到 " + inner);
  nestMark("第 2 层返回 " + (inner + 2));
  return inner + 2;
}

async function firstLayer(orderId: string): Promise<number> {
  nestMark("第 1 层进入 " + orderId);
  await nestWait(0);
  nestMark("第 1 层 await 返回 " + orderId);
  nestMark("第 1 层调用第 2 层");
  const inner = await secondLayer(orderId);
  nestMark("第 1 层拿到 " + inner);
  nestMark("第 1 层返回 " + (inner + 1));
  return inner + 1;
}

async function runNestedLayers(): Promise<void> {
  nestMark("main 同步开始");
  const ids: string[] = ["N1", "N2"];
  let total = 0;
  for (const id of ids) {
    nestMark("main 请求 " + id);
    const value = await firstLayer(id);
    total += value;
    nestMark("main 收到 " + id + " 结果 " + value);
  }
  nestMark("main 全部完成");
  console.log("请求数", ids.length, "合计", total, "步骤总数", nestSeq);
  console.log("顺序", nestTrail.join(">"));
}

runNestedLayers();
