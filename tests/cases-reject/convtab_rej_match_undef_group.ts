// 期望运行时报错：正则匹配结果里的某个分组是 undefined
// 退出码：1
// convtab cell Match -> Arr: a match result used as a string array is a view. When an optional group did not participate,
// Node's array holds undefined at that index; tsn's string array has no such slot, so the program stops explicitly here
// (rather than reading a wrong value). With every group present the cell passes (tests/cases/convtab_p_match_arr.ts).
const m = /(a)(b)?/.exec('a')!;
const xs: string[] = m;
console.log(xs.length);
