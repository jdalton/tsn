// A freshly created dynamic-value array asserted as number[] (@noble/curves' i2osp: Array.from({ length }).fill(0) as number[]).
function i2osp(value: number, length: number): Uint8Array {
  if (length < 0 || length > 4) throw new Error('invalid I2OSP length: ' + length);
  const res = Array.from({ length }).fill(0) as number[];
  for (let i = length - 1; i >= 0; i--) {
    res[i] = value & 0xff;
    value >>>= 8;
  }
  return new Uint8Array(res);
}
console.log(i2osp(0x0102, 2).join(','), i2osp(258, 4).join(','), i2osp(7, 0).length);
const names = Array.from({ length: 3 }).fill('x') as string[];
names[1] = 'y';
console.log(names.join('-'));
