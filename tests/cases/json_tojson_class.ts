// A class's toJSON: JSON.stringify outputs its result
class Temp {
  celsius = 21;
  toJSON(): string {
    return this.celsius + "C";
  }
}
console.log(JSON.stringify(new Temp()));
