// Tests the execution-order contrast between serial await and Promise.all concurrency: both traces can be determined in advance.
let cmpSeq = 0;
const cmpTrail: string[] = [];

function cmpMark(text: string): void {
  cmpSeq++;
  cmpTrail.push(cmpSeq + " " + text);
  console.log("步骤 " + cmpSeq + " " + text);
}

function cmpWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Serial unit: only one timer is pending at a time.
async function serialUnit(id: string): Promise<string> {
  cmpMark("串行发起 " + id);
  await cmpWait(0);
  cmpMark("串行完成 " + id);
  return id;
}

async function runSerial(ids: string[]): Promise<string[]> {
  cmpMark("串行批次开始");
  const out: string[] = [];
  for (const id of ids) {
    const value = await serialUnit(id);
    out.push(value);
    cmpMark("串行收下 " + value);
  }
  cmpMark("串行批次结束");
  return out;
}

// Concurrent unit: delays increase with the index, so the completion order will not coincidentally be the same.
async function parallelUnit(id: string, delay: number): Promise<string> {
  cmpMark("并发发起 " + id + " 延时 " + delay);
  await cmpWait(delay);
  cmpMark("并发完成 " + id);
  return id;
}

async function runParallel(ids: string[]): Promise<string[]> {
  cmpMark("并发批次开始");
  const pending: Promise<string>[] = [];
  for (let i = 0; i < ids.length; i++) {
    pending.push(parallelUnit(ids[i], i));
  }
  cmpMark("并发任务全部挂起");
  const out = await Promise.all(pending);
  cmpMark("并发批次结束");
  return out;
}

async function runSerialVsParallel(): Promise<void> {
  const ids: string[] = ["A", "B", "C"];
  cmpMark("main 同步开始");
  const serial = await runSerial(ids);
  const parallel = await runParallel(ids);
  cmpMark("main 收到两批结果");

  console.log("串行结果", serial.join(","));
  console.log("并发结果", parallel.join(","));
  console.log("步骤总数", cmpSeq);
  console.log("顺序", cmpTrail.join(">"));
}

runSerialVsParallel();
