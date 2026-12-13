// 性能对比：同一份 uuid 源码。时间打到 stderr，结果打到 stdout（node 和 tsn 要一样）。
import v1 from './src/v1.ts';
import v4 from './src/v4.ts';
import v6 from './src/v6.ts';
import v7 from './src/v7.ts';
import parse from './src/parse.ts';
import { unsafeStringify } from './src/stringify.ts';
import v1ToV6 from './src/v1ToV6.ts';
import v6ToV1 from './src/v6ToV1.ts';

const rnds = new Uint8Array(16);
for (let i = 0; i < 16; i++) rnds[i] = i;
const NODE = new Uint8Array([1, 2, 3, 4, 5, 6]);

function run(name: string, f: () => number): void {
  const t0 = Date.now();
  const r = f();
  const ms = Date.now() - t0;
  console.log(name, r);
  console.error(name + ' ' + ms + ' ms');
}

// 生成 v4 字符串（给定随机源，输出确定）
run('v4', () => {
  let acc = 0;
  for (let i = 0; i < 1000000; i++) {
    const s = v4({ random: rnds });
    acc = (acc + s.charCodeAt(0) + s.length) % 1000003;
  }
  return acc;
});

// parse + stringify 往返
run('round', () => {
  let acc = 0;
  for (let i = 0; i < 500000; i++) {
    const s = v4({ random: rnds });
    const b = parse(s);
    acc = (acc + b[i & 15] + unsafeStringify(b).charCodeAt(1)) % 1000003;
  }
  return acc;
});

// v1 生成 + v1→v6→v1 转换
run('v1v6', () => {
  let acc = 0;
  for (let i = 0; i < 200000; i++) {
    const s = v1({ random: rnds, msecs: 1700000000000 + i, nsecs: 0, clockseq: 1, node: NODE });
    acc = (acc + v6ToV1(v1ToV6(s)).charCodeAt(0) + s.length) % 1000003;
  }
  return acc;
});

// v6 / v7（走内部状态机）
run('v6v7', () => {
  let acc = 0;
  for (let i = 0; i < 200000; i++) {
    const s = v6({ random: rnds, msecs: 1700000000000, nsecs: i % 10000, clockseq: 1, node: NODE });
    const s7 = v7({ random: rnds, msecs: 1700000000000, seq: i });
    acc = (acc + s.charCodeAt(2) + s7.charCodeAt(3)) % 1000003;
  }
  return acc;
});
