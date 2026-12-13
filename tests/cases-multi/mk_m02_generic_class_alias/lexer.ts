export class _Lexer<P = string, R = string> {
  tokens: string[] = [];
  opt: P | undefined;
  r: R | undefined;
  static lexInline<P = string, R = string>(src: string): string[] {
    const l = new _Lexer<P, R>();
    return l.inline(src);
  }
  static lex<P = string, R = string>(src: string): string[] {
    return new _Lexer<P, R>().lex(src);
  }
  lex(src: string): string[] { this.tokens.push("block:" + src); return this.tokens; }
  inline(src: string): string[] { this.tokens.push("inline:" + src); return this.tokens; }
}
