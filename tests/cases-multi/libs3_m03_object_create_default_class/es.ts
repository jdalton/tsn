export default class Search {
  query: string[][] | null;
  pattern: string;
  constructor(pattern: string) {
    this.pattern = pattern.toLowerCase();
    this.query = [this.pattern.split(" ")];
  }
  static fromQuery(query: string[][]): Search {
    const s: Search = Object.create(Search.prototype);
    s.pattern = "";
    s.query = query;
    return s;
  }
  run(text: string): boolean {
    return !!this.query && this.query.some((and) => and.every((w) => text.includes(w)));
  }
}
