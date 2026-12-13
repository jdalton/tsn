// TextDecoder's stream option (originally an "expected error" test case; w-net implemented it): a multi-byte character split across two chunks can still be joined
const d = new TextDecoder();
console.log(d.decode(new Uint8Array([104]), { stream: true }));
const bytes = new TextEncoder().encode("中文");
console.log(d.decode(bytes.subarray(0, 2), { stream: true }) + "|" + d.decode(bytes.subarray(2), { stream: true }) + "|" + d.decode());
