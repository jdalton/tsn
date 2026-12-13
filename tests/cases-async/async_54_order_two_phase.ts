// Tests the ordering of a two-phase commit: the prepare phase is concurrent (increasing delays), and once all are ready the commit phase runs serially by participant number.
interface PhaseMember {
  id: string;
  delayMs: number;
  delta: number;
  ready: boolean;
}

interface PhaseVote {
  id: string;
  ready: boolean;
  delta: number;
}

const phaseTrace: string[] = [];

function phaseMark(tag: string): void {
  phaseTrace.push(tag);
  console.log("step", phaseTrace.length, tag);
}

function prepareMember(p: PhaseMember): Promise<PhaseVote> {
  return new Promise<PhaseVote>((resolve) => {
    setTimeout(() => {
      phaseMark("prepared:" + p.id + ":" + (p.ready ? "yes" : "no"));
      resolve({ id: p.id, ready: p.ready, delta: p.delta });
    }, p.delayMs);
  });
}

function commitVote(vote: PhaseVote): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      phaseMark("committed:" + vote.id + ":" + vote.delta);
      resolve(vote.delta);
    }, 1);
  });
}

async function phaseMain(): Promise<void> {
  const members: PhaseMember[] = [
    { id: "P1", delayMs: 0, delta: 120, ready: true },
    { id: "P2", delayMs: 1, delta: 80, ready: true },
    { id: "P3", delayMs: 2, delta: 45, ready: true },
    { id: "P4", delayMs: 3, delta: 15, ready: true },
  ];
  phaseMark("phase-prepare");
  const votes = await Promise.all(members.map((member) => prepareMember(member)));
  const readyVotes = votes.filter((vote) => vote.ready);
  phaseMark("votes:" + readyVotes.length + "/" + votes.length);
  if (readyVotes.length !== votes.length) {
    phaseMark("phase-abort");
    console.log("aborted " + (votes.length - readyVotes.length));
    return;
  }
  phaseMark("phase-commit");
  let total = 0;
  for (let i = 0; i < votes.length; i++) {
    const delta = await commitVote(votes[i]);
    total += delta;
    phaseMark("applied:" + votes[i].id + ":" + total);
  }
  console.log("trace " + phaseTrace.join(">"));
  console.log("participants " + members.length + " committed " + readyVotes.length + " total " + total);
}

phaseMain();
