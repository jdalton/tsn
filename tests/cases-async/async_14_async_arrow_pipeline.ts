// Tests a pipeline of async arrow functions: first map out a set of Promises with increasing delays and evaluate them in parallel, then use compose to chain three async arrows processing values one at a time.
type Step14 = (value: number) => Promise<number>;

function pause14(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

const addBase14: Step14 = async (value) => {
  await pause14(0);
  return value + 50;
};

const applyRate14: Step14 = async (value) => {
  await pause14(1);
  return Math.floor((value * 115) / 100);
};

const cap14: Step14 = async (value) => {
  await pause14(0);
  return value > 500 ? 500 : value;
};

function compose14(steps: Step14[]): Step14 {
  return async (value: number): Promise<number> => {
    let current = value;
    for (const step of steps) {
      current = await step(current);
    }
    return current;
  };
}

const pipeline14 = compose14([addBase14, applyRate14, cap14]);

async function main14(): Promise<void> {
  const inputs: number[] = [100, 220, 380, 90, 440];
  const jobs: Promise<number>[] = inputs.map(async (value, index): Promise<number> => {
    await pause14(index);
    console.log("并行任务", index, "输入", value, "完成");
    return value * 2;
  });
  const doubled = await Promise.all(jobs);
  console.log("并行结果", doubled.join(","));

  let total = 0;
  for (let i = 0; i < inputs.length; i++) {
    const output = await pipeline14(inputs[i]);
    total += output;
    console.log("管道", i, "输入", inputs[i], "输出", output);
  }
  console.log("管道合计", total, "均值", Math.floor(total / inputs.length));
  console.log("并行条数", doubled.length, "管道段数", 3);
}

main14();
