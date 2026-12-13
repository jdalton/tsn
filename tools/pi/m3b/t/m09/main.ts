import { Marked } from "marked";
const m = new Marked();
console.log(m.parse("# hi\n\n*x*"));
