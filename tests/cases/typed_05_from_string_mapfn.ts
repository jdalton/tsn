// Uint8Array.from(string, (c, i) => ...): iterate by code point (@noble/curves' asciiToBytes).
function asciiToBytes(ascii: string): Uint8Array {
  return Uint8Array.from(ascii, (c, i) => {
    const charCode = c.charCodeAt(0);
    if (c.length !== 1 || charCode > 127) {
      throw new RangeError(`string contains non-ASCII character "${ascii[i]}" with code ${charCode} at position ${i}`);
    }
    return charCode;
  });
}
console.log(asciiToBytes('ABC-xyz').join(','));
try {
  asciiToBytes('ab😀');
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
console.log(Uint16Array.from('héllo', (c) => c.charCodeAt(0) * 2).join(' '));
