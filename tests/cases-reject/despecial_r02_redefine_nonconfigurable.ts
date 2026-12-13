// expect-error: again on the non-configurable property id of class Item
// Defining again a field the constructor made non-configurable (Node: TypeError: Cannot redefine property): refused at compile time.
class Item {
  id!: number;
  constructor(id: number) {
    Object.defineProperty(this, "id", { value: id, writable: false, enumerable: true, configurable: false });
  }
}
const it = new Item(1);
Object.defineProperty(it, "id", { value: 2, writable: true, enumerable: true, configurable: true });
console.log(it.id);
export {};
