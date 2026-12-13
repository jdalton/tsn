// es-toolkit getSymbols: Object.getOwnPropertySymbols(o).filter(s => Object.prototype.propertyIsEnumerable.call(o, s)),
// in a program that creates no symbol-keyed properties
function getSymbols(object: any) {
  return Object.getOwnPropertySymbols(object).filter(symbol =>
    Object.prototype.propertyIsEnumerable.call(object, symbol)
  );
}
const o: any = { a: 1, b: [2] };
const keys = [...Object.keys(o), ...getSymbols(o)];
console.log(JSON.stringify(keys), getSymbols([1, 2]).length, getSymbols(new Map()).length, Object.getOwnPropertySymbols({ x: 1 }).length);
