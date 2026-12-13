import { globalThis } from './globalThis.ts';

export const DOMException: typeof globalThis.DOMException =
  typeof globalThis.DOMException !== 'undefined'
    ? globalThis.DOMException
    : (Error as unknown as typeof globalThis.DOMException);
