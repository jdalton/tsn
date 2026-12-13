/**
 * Internal webcrypto alias.
 * We use WebCrypto aka globalThis.crypto, which exists in browsers and node.js 16+.
 * See utils.ts for details.
 * @module
 */
// tsn patch: originally it was `declare const globalThis: Record<string, any>` then looked up by string key, with type any.
export const crypto: Crypto = globalThis.crypto;
