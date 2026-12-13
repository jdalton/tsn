// Tests new Promise with setTimeout simulating async IO: serially read each shelf's inventory snapshot, accumulate the differences and find the largest shortage.
interface Shelf {
  code: string;
  expected: number;
  counted: number;
  delayMs: number;
}

function readShelf(shelf: Shelf): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => {
      resolve(shelf.counted - shelf.expected);
    }, shelf.delayMs);
  });
}

const shelves: Shelf[] = [
  { code: "A-01", expected: 120, counted: 117, delayMs: 0 },
  { code: "A-02", expected: 80, counted: 80, delayMs: 1 },
  { code: "B-07", expected: 45, counted: 41, delayMs: 2 },
  { code: "B-08", expected: 60, counted: 62, delayMs: 0 },
  { code: "C-03", expected: 30, counted: 26, delayMs: 1 },
];

async function mainStocktake(): Promise<void> {
  let runningDiff = 0;
  let shortageTotal = 0;
  let mismatch = 0;
  let worstCode = "";
  let worstDiff = 0;
  for (const shelf of shelves) {
    const diff = await readShelf(shelf);
    runningDiff += diff;
    if (diff !== 0) {
      mismatch++;
    }
    if (diff < worstDiff) {
      worstDiff = diff;
      worstCode = shelf.code;
    }
    if (diff < 0) {
      shortageTotal += -diff;
    }
    console.log("货架", shelf.code, "延时", shelf.delayMs, "差异", diff, "累计", runningDiff);
  }
  console.log("盘点", shelves.length, "个 异常", mismatch, "短缺", shortageTotal);
  console.log("最差货架", worstCode, "差异", worstDiff, "净差异", runningDiff);
  console.log("账实相符", runningDiff === 0, "有短缺", shortageTotal > 0);
}

mainStocktake();
