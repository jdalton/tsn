import PQueue from './source/index.ts';

// 不用定时器（tsn 的定时器走逻辑时钟，Node 是真时间），只量排队、优先级、事件、Promise 的开销
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

async function plain(n: number): Promise<number> {
  const queue = new PQueue({ concurrency: 4 });
  let sum = 0;
  const ps: Promise<number>[] = [];
  for (let i = 0; i < n; i++) ps.push(queue.add(async () => { sum += i % 7; return i; }));
  const rs = await Promise.all(ps);
  await queue.onIdle();
  return sum + rs.length;
}

async function prio(n: number): Promise<number> {
  const queue = new PQueue({ concurrency: 1, autoStart: false });
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = Math.floor(rnd() * 100);
    queue.add(() => { out.push(p); }, { priority: p });
  }
  queue.start();
  await queue.onIdle();
  let ok = 0;
  for (let i = 1; i < out.length; i++) if (out[i - 1] >= out[i]) ok++;
  return ok;
}

async function withEvents(n: number): Promise<number> {
  const queue = new PQueue({ concurrency: 8 });
  let completed = 0;
  let active = 0;
  queue.addEventListener('completed', () => { completed++; });
  queue.addEventListener('active', () => { active++; });
  // 数组的元素类型写成 Task 的样子（tsn：Array.from 造出的 (() => Promise<number>)[] 换成 Task<number>[] 要抄数组，还不支持）
  const tasks: Array<() => number | PromiseLike<number>> = [];
  for (let i = 0; i < n; i++) tasks.push(async () => i * 2);
  const all = await queue.addAll(tasks);
  await queue.onIdle();
  return completed + active + all.length;
}

async function main(): Promise<void> {
  const t0 = Date.now();
  const a = await plain(100000);
  const b = await prio(50000);
  const c = await withEvents(50000);
  console.log('plain', a, 'prio', b, 'events', c);
  void t0;
}
main();
