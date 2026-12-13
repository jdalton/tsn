// Tests the ordering of microtasks vs setTimeout: the sync section, multiple thens in registration order, the timer and thens nested inside the timer.
let microSeq = 0;
const microTrail: string[] = [];
let microCount = 0;
let timerCount = 0;

function microMark(text: string): void {
  microSeq++;
  microTrail.push(microSeq + " " + text);
  console.log("步骤 " + microSeq + " " + text);
}

async function runMicroTimerOrder(): Promise<void> {
  microMark("同步段开始");
  const first = Promise.resolve("A");
  first.then((value) => {
    microCount++;
    microMark("第一个 then 收到 " + value);
  });
  first.then((value) => {
    microCount++;
    microMark("第二个 then 收到 " + value);
  });
  Promise.resolve("B").then((value) => {
    microCount++;
    microMark("第三个 then 收到 " + value);
  });
  microMark("同步段结束，三个 then 已按顺序注册");

  const done = new Promise<void>((resolve) => {
    setTimeout(() => {
      timerCount++;
      microMark("第一个 timer 回调");
      Promise.resolve("C")
        .then((value) => {
          microCount++;
          microMark("timer 内 then 收到 " + value);
          return Promise.resolve(value + "+1");
        })
        .then((value) => {
          microCount++;
          microMark("timer 内嵌套 then 收到 " + value);
        });
      setTimeout(() => {
        timerCount++;
        microMark("第二个 timer 回调");
        resolve();
      }, 0);
    }, 0);
  });

  await done;
  microMark("main 在 timer 之后恢复");
  console.log("微任务次数", microCount, "timer 次数", timerCount, "步骤总数", microSeq);
  console.log("顺序", microTrail.join(">"));
}

runMicroTimerOrder();
