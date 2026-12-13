// A cast used only to probe the shape (@noble/curves fft.ts's isPoly): v remains a dynamic value, and typeof v.member is checked at runtime
const isPoly = (x: any): boolean => {
  if (Array.isArray(x)) return true;
  if (!ArrayBuffer.isView(x)) return false;
  const v = x as unknown as ArrayLike<unknown> & { slice?: unknown; [Symbol.iterator]?: unknown };
  return typeof v.length === 'number' && typeof v.slice === 'function' && typeof v[Symbol.iterator] === 'function';
};
console.log(isPoly([1n]), isPoly(new Uint8Array(2)), isPoly(new DataView(new ArrayBuffer(4))), isPoly(3), isPoly({ length: 1 }));
