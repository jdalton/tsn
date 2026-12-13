// Tests serial reduction of async reads with reduce: the accumulator awaits the next item, finally computing the total, max and average.
interface ReduceReading {
  id: string;
  value: number;
}

interface ReduceAcc {
  sum: number;
  count: number;
  max: number;
  ids: string[];
}

function loadReading(reading: ReduceReading, delay: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(reading.value), delay);
  });
}

async function mainReduceAcc(): Promise<void> {
  const readings: ReduceReading[] = [
    { id: "S1", value: 120 },
    { id: "S2", value: 35 },
    { id: "S3", value: 88 },
    { id: "S4", value: 240 },
    { id: "S5", value: 61 },
    { id: "S6", value: 15 },
  ];
  const init: ReduceAcc = { sum: 0, count: 0, max: 0, ids: [] };
  const result = await readings.reduce<Promise<ReduceAcc>>(async (pending, reading, index) => {
    const acc = await pending;
    const value = await loadReading(reading, index % 5);
    acc.sum += value;
    acc.count++;
    if (value > acc.max) acc.max = value;
    acc.ids.push(reading.id);
    console.log("归约", reading.id, "值", value, "累计", acc.sum);
    return acc;
  }, Promise.resolve(init));
  const average = Math.floor(result.sum / result.count);
  const spread = result.max - Math.floor(result.sum / result.count);
  console.log("纳入编号", result.ids.join(","));
  console.log("总量", result.sum, "项数", result.count, "最大值", result.max);
  console.log("平均值", average, "最大值与均值差", spread);
  console.log("归约是否完整", result.count === readings.length && result.ids.length === readings.length);
}

mainReduceAcc();
