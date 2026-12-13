// WS8: a constructor parameter named like a generic class of the program (`Page`; openai's PagePromise takes `Page`) is that
// parameter, not the class: `new Page()` constructs whatever class was passed in.
class Page<T> {
  v?: T;
  kind(): string { return "Page"; }
}
class Base {
  kind(): string { return "Base"; }
}
class Special extends Base {
  kind(): string { return "Special"; }
}
function make(Page: new () => Base): string {
  return new Page().kind();
}
console.log(make(Special), make(Base), new Page<number>().kind());
