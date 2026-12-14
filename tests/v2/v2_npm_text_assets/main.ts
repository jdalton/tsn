//= txt: Hello from prompt.txt! | Line 2 with unicode: café — ✓ | same=true
//= md: # Skill Guide | lines=5
//= tpl: template: {{name}}
import promptText from "./prompt.txt";
import skillMd from "./skill.md" with { type: "text" };
import customTpl from "./custom.tpl" with { type: "text" };
import { reexportedPrompt } from "./reexport.ts";

const txtLines = promptText.trim().split("\n");
console.log("txt:", txtLines[0], "|", txtLines[1], "|", "same=" + (promptText === reexportedPrompt));
const mdLines = skillMd.split("\n");
console.log("md:", mdLines[0], "|", "lines=" + mdLines.length);
console.log("tpl:", customTpl.trim());
