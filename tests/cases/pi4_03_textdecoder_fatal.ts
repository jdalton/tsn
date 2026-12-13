// TextDecoder's fatal option: invalid UTF-8 throws TypeError (code and message same as Node)
function tryDecode(d: TextDecoder, bytes: number[], stream: boolean): string {
  try {
    return "ok:" + d.decode(new Uint8Array(bytes), { stream });
  } catch (e) {
    const err = e as Error;
    return "err:" + (err instanceof TypeError) + ":" + err.name + ":" + err.message;
  }
}
const strict = new TextDecoder("utf-8", { fatal: true });
const loose = new TextDecoder();
console.log(strict.fatal, loose.fatal);
console.log(tryDecode(strict, [104, 105, 0xe4, 0xbd, 0xa0], false));
console.log(tryDecode(strict, [0xff, 0x41], false));
console.log(tryDecode(strict, [0xc0, 0x80], false));
console.log(tryDecode(strict, [0xed, 0xa0, 0x80], false));
console.log(tryDecode(strict, [0xf4, 0x90, 0x80, 0x80], false));
console.log(tryDecode(strict, [0x41, 0x80], false));
console.log(tryDecode(loose, [0xff, 0x41], false));
// Streaming: an incomplete sequence at the end is held and completed by the next chunk
console.log(tryDecode(strict, [0x41, 0xe4, 0xbd], true));
console.log(tryDecode(strict, [0xa0, 0x42], false));
// Still incomplete when the stream ends: throws
console.log(tryDecode(strict, [0x43, 0xe4], true));
console.log(tryDecode(strict, [], false));
// After an error the decoder returns to the start
console.log(tryDecode(strict, [0xef, 0xbb, 0xbf, 0x44], false));
