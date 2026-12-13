// expect-error: error[TSN2031]: currently only a written-out { stream: … } is supported as TextDecoder.decode options
const d = new TextDecoder();
const o = { stream: true };
console.log(d.decode(new Uint8Array([104]), o));
