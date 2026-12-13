export class Page<Item> {
  items: Item[];
  constructor(items: Item[]) {
    this.items = items;
  }
  first(): Item | undefined {
    return this.items[0];
  }
}
export class CursorPage<Item extends { id: string }> extends Page<Item> {
  nextCursor(): string | undefined {
    return this.items[this.items.length - 1]?.id;
  }
}
