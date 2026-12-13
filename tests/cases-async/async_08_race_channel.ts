// Tests Promise.race: three mirror sources respond with increasing delays of 0/1/2 ms, the first to return wins, and the remaining results are drained afterwards.
interface Mirror {
  name: string;
  delayMs: number;
  payloadKb: number;
}

function fetchMirror(mirror: Mirror): Promise<string> {
  return new Promise<string>((resolve) => {
    setTimeout(() => {
      resolve(mirror.name + ":" + mirror.payloadKb + "KB");
    }, mirror.delayMs);
  });
}

async function mainMirrorRace(): Promise<void> {
  const mirrors: Mirror[] = [
    { name: "华东节点", delayMs: 0, payloadKb: 512 },
    { name: "华北节点", delayMs: 1, payloadKb: 480 },
    { name: "华南节点", delayMs: 2, payloadKb: 460 },
  ];
  const tasks: Promise<string>[] = [];
  for (const mirror of mirrors) {
    tasks.push(fetchMirror(mirror));
  }
  const winner = await Promise.race(tasks);
  console.log("胜出", winner);
  const all = await Promise.all(tasks);
  let winnerIndex = 0;
  for (let i = 0; i < all.length; i++) {
    if (all[i] === winner) {
      winnerIndex = i;
    }
  }
  console.log("全部返回", all.length, all.join(" | "));
  console.log("胜出下标", winnerIndex, "胜出名称", mirrors[winnerIndex].name);
  console.log("剩余节点", all.length - 1, "最慢", all[all.length - 1]);
  console.log("胜出延时最小", mirrors[winnerIndex].delayMs === 0);
}

mainMirrorRace();
