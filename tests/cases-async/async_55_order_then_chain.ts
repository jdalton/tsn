// Tests a pure .then/.finally chain: every link prints its number, and after the last link returns the full trace is printed.
interface ChainStage {
  name: string;
  add: number;
  delayMs: number;
}

const chainTrace: string[] = [];

function chainMark(tag: string): void {
  chainTrace.push(tag);
  console.log("step", chainTrace.length, tag);
}

function runChainStage(stage: ChainStage, input: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      resolve(input + stage.add);
    }, stage.delayMs);
  });
}

function chainMain(): Promise<void> {
  const stages: ChainStage[] = [
    { name: "ring1", add: 5, delayMs: 0 },
    { name: "ring2", add: 7, delayMs: 1 },
    { name: "ring3", add: 3, delayMs: 2 },
  ];
  chainMark("chain:open");
  return runChainStage(stages[0], 10)
    .then((value) => {
      chainMark("ring1-return:" + value);
      return runChainStage(stages[1], value);
    })
    .then((value) => {
      chainMark("ring2-return:" + value);
      return runChainStage(stages[2], value);
    })
    .then((value) => {
      chainMark("ring3-return:" + value);
      return value * 2;
    })
    .finally(() => {
      chainMark("chain:finally");
    })
    .then((final) => {
      chainMark("chain:terminal:" + final);
      console.log("trace " + chainTrace.join(">"));
      console.log("steps " + chainTrace.length + " stages " + stages.length + " final " + final);
    });
}

chainMain();
