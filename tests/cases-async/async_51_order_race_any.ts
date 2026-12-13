// Tests the start and completion order of Promise.race and Promise.any: concurrent tasks have increasing delays, and the first finisher is determined by the delay values.
interface RaceJob {
  id: string;
  delayMs: number;
  score: number;
}

const raceTrace: string[] = [];

function raceMark(tag: string): void {
  raceTrace.push(tag);
  console.log("step", raceTrace.length, tag);
}

function raceLater(id: string, delayMs: number, score: number): Promise<string> {
  return new Promise<string>((resolve) => {
    setTimeout(() => {
      resolve(id + ":" + score);
    }, delayMs);
  });
}

function raceStart(job: RaceJob): Promise<string> {
  raceMark("launch:" + job.id);
  return raceLater(job.id, job.delayMs, job.score);
}

async function raceRound(jobs: RaceJob[]): Promise<string> {
  raceMark("race-open");
  const pending = jobs.map((job) => raceStart(job));
  const winner = await Promise.race(pending);
  raceMark("race-winner:" + winner);
  const all = await Promise.all(pending);
  raceMark("race-flush:" + all.join(","));
  return winner;
}

async function anyRound(jobs: RaceJob[]): Promise<string> {
  raceMark("any-open");
  const pending: Promise<string>[] = [];
  for (const job of jobs) {
    raceMark("launch:" + job.id);
    if (job.score < 0) {
      pending.push(
        new Promise<string>((_resolve, reject) => {
          setTimeout(() => {
            reject(new Error("bad:" + job.id));
          }, job.delayMs);
        })
      );
    } else {
      pending.push(raceLater(job.id, job.delayMs, job.score));
    }
  }
  const first = await Promise.any(pending);
  raceMark("any-first:" + first);
  const settled = await Promise.allSettled(pending);
  const states: string[] = [];
  for (const item of settled) {
    states.push(item.status === "fulfilled" ? "ok" : "err");
  }
  raceMark("any-states:" + states.join(","));
  return first;
}

async function raceMain(): Promise<void> {
  const racers: RaceJob[] = [
    { id: "r0", delayMs: 0, score: 10 },
    { id: "r1", delayMs: 1, score: 20 },
    { id: "r2", delayMs: 2, score: 30 },
  ];
  const raceWinner = await raceRound(racers);
  const contenders: RaceJob[] = [
    { id: "a0", delayMs: 0, score: -1 },
    { id: "a1", delayMs: 1, score: 60 },
    { id: "a2", delayMs: 2, score: 90 },
  ];
  const anyWinner = await anyRound(contenders);
  console.log("winner " + raceWinner + "|" + anyWinner);
  console.log("trace " + raceTrace.join(">"));
  console.log("steps " + raceTrace.length + " racers " + racers.length + " contenders " + contenders.length);
}

raceMain();
