export class Cred {
  constructor(readonly key: string) {}
  get(): string { return this.key; }
}
