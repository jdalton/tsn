export enum TokenKind { Open = 1, Close, Text, Comment = 10 }
export const enum CharCodes { Tab = 0x9, NewLine = 0xa, Space = 0x20, Lt = 0x3c, Gt = 0x3e }
export enum Mode { Html = "html", Xml = "xml" }
export function isWs(c: number): boolean {
  return c === CharCodes.Space || c === CharCodes.Tab || c === CharCodes.NewLine;
}
