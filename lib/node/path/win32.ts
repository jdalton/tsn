// node:path/win32: path.win32 and its members.
import { posix, win32 } from "../path.ts";
export const sep = win32.sep;
export const delimiter = win32.delimiter;
export const resolve = win32.resolve;
export const normalize = win32.normalize;
export const isAbsolute = win32.isAbsolute;
export const join = win32.join;
export const relative = win32.relative;
export const toNamespacedPath = win32.toNamespacedPath;
export const matchesGlob = win32.matchesGlob;
export const dirname = win32.dirname;
export const basename = win32.basename;
export const extname = win32.extname;
export const format = win32.format;
export const parse = win32.parse;
export { posix, win32 };
export default win32;
