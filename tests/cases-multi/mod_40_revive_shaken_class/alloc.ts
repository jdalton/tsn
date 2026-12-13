export class IdAllocator {
  #next: number;
  constructor(next: number) { this.#next = next; }
  get value(): number { return this.#next; }
  mint(): number { return this.#next++; }
}
