// pi's theme.ts: `import chalk from "chalk"` (real package, chalk 6 declarations: ChalkInstance is callable),
// methods of a class forward to chalk.<style>(text).
import chalk from "chalk";

chalk.level = 1;

class Styler {
  bold(text: string): string {
    return chalk.bold(text);
  }
  italic(text: string): string {
    return chalk.italic(text);
  }
  underline(text: string): string {
    return chalk.underline(text);
  }
  inverse(text: string): string {
    return chalk.inverse(text);
  }
  strikethrough(text: string): string {
    return chalk.strikethrough(text);
  }
}

const s = new Styler();
console.log(JSON.stringify(s.bold("b")));
console.log(JSON.stringify(s.italic("i")));
console.log(JSON.stringify(s.underline("u")));
console.log(JSON.stringify(s.inverse("v")));
console.log(JSON.stringify(s.strikethrough("s")));
console.log(JSON.stringify(chalk.red("r") + chalk.dim("d")));
console.log(JSON.stringify(s.bold("x\ny")));
chalk.level = 0;
console.log(JSON.stringify(s.bold("plain")));

// Style as a value, chaining, nesting, the root call, level validation.
chalk.level = 1;
const pick = (kind: string) => (kind === "error" ? chalk.red : kind === "warning" ? chalk.yellow : chalk.dim);
console.log(JSON.stringify(pick("error")("e") + pick("warning")("w") + pick("x")("d")));
console.log(JSON.stringify(chalk.red.bold("rb")));
console.log(JSON.stringify(chalk.bold(chalk.yellow("Update") + " note")));
console.log(JSON.stringify(chalk.red("a" + chalk.cyan("b") + "c\r\nd")));
console.log(JSON.stringify(chalk.green.underline("x" + chalk.green("y") + "z\nw")));
console.log(JSON.stringify(chalk("root") + chalk.dim(undefined) + chalk.red("")));
console.log(chalk.red === chalk.red, chalk.level, chalk.red.level);
chalk.red.level = 0;
console.log(chalk.level, JSON.stringify(chalk.cyan("off")));
try {
  chalk.level = (2 + 2) as 0;
} catch (e) {
  console.log((e as Error).message, chalk.level);
}
const stack: string | undefined = undefined;
console.log(JSON.stringify(chalk.dim(stack)));
