// toString(radix) on number | bigint: split by the runtime kind.
const isInt = (v: unknown): v is number | bigint => typeof v === 'bigint' || Number.isInteger(v)
function show(v: unknown, radix: number, prefix: string): string {
  if (isInt(v)) {
    const str = v.toString(radix)
    return prefix + str + '/' + v.toString()
  }
  return 'x'
}
console.log(show(255, 16, '0x'), show(255n, 2, '0b'), show(-8, 8, '0o'), show(-123456789012345678901234567890n, 36, ''), show('s', 2, ''))
