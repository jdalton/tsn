// A JavaScript module that re-exports the default import of a JSON module (cli-boxes: `import cliBoxes from
// './boxes.json' with {type: 'json'}; export default cliBoxes;`, which boxen imports): the importer gets the file's one
// object.
// @ts-ignore
import boxes, { named, again, width } from "jbox";
const b: any = boxes;
console.log(JSON.stringify(b));
console.log(b === named, b === again, Object.keys(b).join(","), b.single.topLeft + b.double.top, width("double"));
b.single.width = 9;
console.log(width("single"), (named as any).single.width, (again as any).list.length, typeof (again as any).list[5].deep);
