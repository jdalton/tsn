const TABLE = [1, 2, 3];
function helper(x: number): number {
  return x + TABLE[0];
}
export class Box {
  v: number;
  w = TABLE.length;
  constructor(v: number) { this.v = v; }
  bump(): number { return helper(this.v); }
}
export class Big extends Box {
  constructor() { super(TABLE[1]); }
  get twice(): number { return helper(this.v) * 2; }
  static make(): Big { return new Big(); }
}
