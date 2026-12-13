// Tests Promise.any: two of three cache nodes fail to read; as long as one succeeds the whole succeeds, and the first successful data is returned.
interface CacheNode {
  node: string;
  delayMs: number;
  hits: number;
  online: boolean;
}

function readNode(node: CacheNode): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    setTimeout(() => {
      if (!node.online) {
        reject(new Error(node.node + " 连接超时"));
        return;
      }
      resolve(node.hits);
    }, node.delayMs);
  });
}

async function mainCacheAny(): Promise<void> {
  const nodes: CacheNode[] = [
    { node: "cache-a", delayMs: 0, hits: 0, online: false },
    { node: "cache-b", delayMs: 1, hits: 742, online: true },
    { node: "cache-c", delayMs: 2, hits: 0, online: false },
  ];
  const tasks: Promise<number>[] = [];
  for (const node of nodes) {
    tasks.push(readNode(node));
  }
  const first = await Promise.any(tasks);
  console.log("首个成功命中", first);
  const results = await Promise.allSettled(tasks);
  let okCount = 0;
  let failCount = 0;
  const statuses: string[] = [];
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    if (result.status === "fulfilled") {
      okCount++;
      statuses.push(nodes[i].node + "=ok:" + result.value);
    } else {
      failCount++;
      const reason = result.reason instanceof Error ? result.reason.message : "未知";
      statuses.push(nodes[i].node + "=fail:" + reason);
    }
  }
  console.log("节点结果", statuses.join(" | "));
  console.log("成功", okCount, "失败", failCount, "总数", results.length);
  console.log("any 已成功", okCount >= 1, "命中是否为正", first > 0);
}

mainCacheAny();
