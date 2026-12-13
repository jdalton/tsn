// Reading an optional field on a type parameter inside a generic instantiation, while the instantiation's type doesn't have it (validateSigOpts from @noble/curves): reading it yields undefined
type SignOpts = { lowS?: boolean; extra?: string; format?: string };
type VerifyOpts = { lowS?: boolean; format?: string };
function norm<T extends SignOpts>(o: T): string {
  const lowS = o.lowS === undefined ? true : o.lowS;
  const extra = o.extra === undefined ? 'none' : o.extra;
  const format = o.format === undefined ? 'compact' : o.format;
  return `${lowS} ${extra} ${format}`;
}
const v: VerifyOpts = { lowS: false };
console.log(norm(v));
console.log(norm({ lowS: true, extra: 'e', format: 'der' }));
