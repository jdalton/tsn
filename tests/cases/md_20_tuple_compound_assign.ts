// Compound assignment on an element of a tuple whose items have different types (micromark-extension-gfm-table's EditMap:
// `editMap.map[index][1] += remove`, Change = [number, number, Array<Event>]).
type Change = [number, number, Array<string>];
const map: Change[] = [[0, 1, ["a"]], [5, 0, []]];
function add(at: number, remove: number, items: string[]): void {
  let index = 0;
  while (index < map.length) {
    if (map[index][0] === at) {
      map[index][1] += remove;
      map[index][2].push(...items);
      return;
    }
    index++;
  }
  map.push([at, remove, items]);
}
add(5, 2, ["x", "y"]);
add(0, 3, []);
add(9, 1, ["z"]);
type Named = [string, number];
const names: Named[] = [["n", 1]];
names[0][0] += "-suffix";
names[0][1] *= 7;
console.log(JSON.stringify(map), JSON.stringify(names));
