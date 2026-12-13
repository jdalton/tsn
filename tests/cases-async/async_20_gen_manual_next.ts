// Tests the hand-written asyncIterator protocol: manual next() pulls pages on demand, builds a string to print the { value, done } fields and demonstrates backpressure.
interface Page20 {
  index: number;
  from: number;
  items: number;
}

function pause20(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function* pager20(total: number): AsyncGenerator<Page20, string, number> {
  let cursor = 0;
  let want = 1;
  let index = 0;
  while (cursor < total) {
    await pause20(0);
    const items = Math.min(want, total - cursor);
    const page: Page20 = { index, from: cursor, items };
    cursor += items;
    index++;
    console.log("生成器-产出页" + page.index, "数量", items, "剩余", total - cursor);
    const demand = yield page;
    if (typeof demand === "number" && demand > 0) {
      want = demand;
    }
  }
  return "共" + cursor + "条";
}

function formatPage20(page: Page20): string {
  return "{ index: " + page.index + ", from: " + page.from + ", items: " + page.items + " }";
}

async function main20(): Promise<void> {
  const iterator = pager20(7);
  let pulls = 0;
  let received = 0;
  let pages = 0;
  while (true) {
    const step = await iterator.next(pulls === 0 ? 1 : pulls + 1);
    pulls++;
    if (step.done === true) {
      console.log("第" + pulls + "次 next { value: " + step.value + ", done: true }");
      break;
    }
    pages++;
    received += step.value.items;
    console.log("第" + pulls + "次 next { value: " + formatPage20(step.value) + ", done: false }");
    console.log("  当前累计", received, "条");
  }
  console.log("拉取次数", pulls, "页数", pages, "条数", received);
  console.log("按需拉取", pages === 4 ? "每次 next 才产出一页" : "异常");
}

main20();
