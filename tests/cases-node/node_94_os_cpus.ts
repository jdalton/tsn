// os.cpus(): one entry per logical CPU. Here we don't compare the exact times (they differ each run), but the structure, model, speed, and the types of the time fields;
// Also check available parallelism, endianness, EOL, and such.
import { cpus, availableParallelism, endianness, EOL, devNull } from "node:os";

const list = cpus();
console.log("CPU 数量大于 0 " + String(list.length > 0));
console.log("数量等于 availableParallelism " + String(list.length === availableParallelism()));
const first = list[0];
console.log("型号非空 " + String(first.model.length > 0) + " 型号 [" + first.model + "]");
console.log("速度和 times 是数字 " + String(typeof first.speed) + " " + String(typeof first.times.user));
console.log("times 五个字段 " + String(typeof first.times.nice) + String(typeof first.times.sys) + String(typeof first.times.idle) + String(typeof first.times.irq));
console.log("times 都不小于 0 " + String(first.times.user >= 0 && first.times.nice >= 0 && first.times.sys >= 0 && first.times.idle >= 0 && first.times.irq >= 0));
console.log("user 是大数（毫秒，不是 jiffies） " + String(first.times.user > 1000));

// Every entry's model is non-empty (not comparing "all the same": on some machines Node reports unknown for some cores)
let allNamed = true;
for (const c of list) {
  if (c.model.length === 0) allNamed = false;
}
console.log("型号都非空 " + String(allNamed));

// Use cpus().length as the thread count (the usage in pi)
const workers = cpus().length;
console.log("线程数 " + String(workers) + " 介于 1 和 1024 " + String(workers >= 1 && workers <= 1024));

console.log("endianness " + endianness());
console.log("EOL 长度 " + String(EOL.length) + " 是换行 " + String(EOL === "\n"));
console.log("devNull " + devNull);
