// In a loop, continue may happen before writing: some positions of new Array(n) are left as holes; forEach skips them like Node.
// Was cases-reject/libs1_r05 (stopped at the first unfilled hole); after merging master (fuzzfix2: callback methods skip recorded holes)
// it matches Node.
function odds(n: number): number[] {
  const r: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) continue;
    r[i] = i;
  }
  return r;
}
odds(4).forEach((x) => console.log(x));
