// values live into a catch / finally handler survive collections inside the try (rooted along the exception edge)
function work(n: number, failAt: number): string {
  const kept = { tag: "kept", list: [1, 2, 3] };
  let acc = "";
  let last: number[] = [];
  try {
    for (let i = 0; i < n; i++) {
      last = [i, i * 2, i * 3];
      acc = acc + "x";
      if (i === failAt) {
        const o: any = {};
        o.missing();
      }
    }
  } catch (e) {
    return kept.tag + " " + kept.list.length + " " + last.join(",") + " " + acc.length;
  } finally {
    console.log("finally", kept.tag, last[0]);
  }
  return "done " + acc.length + " " + kept.list[2];
}
console.log(work(50, 1000));
console.log(work(50, 30));
