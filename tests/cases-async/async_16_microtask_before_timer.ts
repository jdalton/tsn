// Tests the ordering of microtasks vs macrotasks: after sync code, Promise.then microtasks always come before setTimeout; multiple nesting levels are numbered step by step and the full order is printed.
function sleep16(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function main16(): Promise<void> {
  let step = 0;
  const order: string[] = [];

  function mark(tag: string): void {
    step++;
    order.push(tag);
    console.log("步骤" + step + " " + tag);
  }

  mark("同步-开始");
  Promise.resolve().then(() => {
    mark("微任务-甲");
    Promise.resolve().then(() => {
      mark("微任务-甲的嵌套");
    });
  });
  Promise.resolve().then(() => {
    mark("微任务-乙");
  });
  setTimeout(() => {
    mark("宏任务-0ms");
    Promise.resolve().then(() => {
      mark("宏任务里派生的微任务");
    });
  }, 0);
  setTimeout(() => {
    mark("宏任务-2ms");
  }, 2);
  mark("同步-结束");

  await sleep16(4);
  mark("汇总-打印");
  console.log("执行顺序", order.join(" > "));
  console.log("微任务先于宏任务", order.indexOf("微任务-甲") < order.indexOf("宏任务-0ms"));
  console.log("总步数", step, "其中微任务", 3);
}

main16();
