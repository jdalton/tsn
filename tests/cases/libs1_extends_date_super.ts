// Subclassing Date: super(string / Date / number) follows the several forms of new Date(...)
class D extends Date {
  tag: string;
  constructor(date: string | Date | number) {
    if (typeof date === "string") date = date + "Z";
    super(date);
    this.tag = "t";
  }
}
console.log(new D("2021-07-01T12:00:00").toISOString());
console.log(new D(new Date(5)).toISOString());
console.log(new D(86400000).toISOString(), new D(0).tag);
console.log(new D("nope").getTime());
