// Timing workload (release bar, pi/daemon load; tools/release-bar.sh -> tools/remote-pirun.sh --time): the components of
// tests/pirun/tui/render_components.ts built and rendered ROUNDS times (argv[2], default 1) at several widths, the way a TUI
// redraws on every keystroke / resize. Prints only a checksum of what was rendered (line count, total visible width, total length).
import { Box } from "../../src/components/box.ts";
import { HStack } from "../../src/components/h-stack.ts";
import { Input } from "../../src/components/input.ts";
import { Markdown, type MarkdownTheme } from "../../src/components/markdown.ts";
import { type SelectItem, SelectList, type SelectListTheme } from "../../src/components/select-list.ts";
import { Spacer } from "../../src/components/spacer.ts";
import { Text } from "../../src/components/text.ts";
import { TruncatedText } from "../../src/components/truncated-text.ts";
import { VStack } from "../../src/components/v-stack.ts";
import { truncateToWidth, visibleWidth, wrapTextWithAnsi } from "../../src/utils.ts";

// SGR styling written out (chalk at level 3 produces the same sequences)
const sgr = (open: number, close: number) => (t: string) => `\x1b[${open}m${t}\x1b[${close}m`;
const chalk = {
	red: sgr(31, 39), green: sgr(32, 39), yellow: sgr(33, 39), blue: sgr(34, 39), cyan: sgr(36, 39),
	bold: sgr(1, 22), dim: sgr(2, 22), italic: sgr(3, 23), underline: sgr(4, 24), strikethrough: sgr(9, 29), bgBlue: sgr(44, 49),
	boldCyan: (t: string) => sgr(1, 22)(sgr(36, 39)(t)),
};

const selectTheme: SelectListTheme = {
	selectedPrefix: (t: string) => chalk.blue(t),
	selectedText: (t: string) => chalk.bold(t),
	description: (t: string) => chalk.dim(t),
	scrollInfo: (t: string) => chalk.dim(t),
	noMatch: (t: string) => chalk.dim(t),
};
const mdTheme: MarkdownTheme = {
	heading: (t: string) => chalk.boldCyan(t),
	link: (t: string) => chalk.blue(t),
	linkUrl: (t: string) => chalk.dim(t),
	code: (t: string) => chalk.yellow(t),
	codeBlock: (t: string) => chalk.green(t),
	codeBlockBorder: (t: string) => chalk.dim(t),
	quote: (t: string) => chalk.italic(t),
	quoteBorder: (t: string) => chalk.dim(t),
	hr: (t: string) => chalk.dim(t),
	listBullet: (t: string) => chalk.cyan(t),
	bold: (t: string) => chalk.bold(t),
	italic: (t: string) => chalk.italic(t),
	strikethrough: (t: string) => chalk.strikethrough(t),
	underline: (t: string) => chalk.underline(t),
};

let lines = 0, width = 0, chars = 0, picked = "";
function take(ls: readonly string[]): void {
	for (const l of ls) { lines++; width += visibleWidth(l); chars += l.length; }
}
const items: SelectItem[] = [
	{ value: "a", label: "alpha", description: "first letter" },
	{ value: "b", label: "beta", description: "second letter, with a long description" },
	{ value: "c", label: "gamma" },
	{ value: "d", label: "delta", description: "fourth" },
	{ value: "e", label: "epsilon", description: "fifth" },
];
const mdSource = [
	"# Title",
	"",
	"Some **bold**, *italic*, `code` and a [link](https://example.com).",
	"",
	"- item one",
	"- item two with more words to wrap",
	"  1. nested",
	"",
	"> quoted text",
	"",
	"```ts",
	"const x = 1;",
	"```",
	"",
	"| a | b |",
	"|---|---|",
	"| 1 | two |",
	"",
	"---",
	"done",
].join("\n");
const ROUNDS = Number(process.argv[2] || "1");
for (let r = 0; r < ROUNDS; r++) {
	const w = 20 + (r % 41);
	take(wrapTextWithAnsi(`${chalk.green("green words")} and plain words that wrap around the edge 日本語のテキスト ${r}`, w));
	chars += truncateToWidth("hello wonderful world", w % 15 + 3).length + truncateToWidth(chalk.bold("bold text here"), 8, "…").length;
	take(new Text("The quick brown fox jumps over the lazy dog. 日本語も折り返す。", 1, 1).render(w));
	take(new TruncatedText("A single long line that will be cut at the width\nsecond", 1, 0).render(w));
	const box = new Box(2, 1, (t: string) => chalk.bgBlue(t));
	box.addChild(new Text("inside the box", 0, 0));
	box.addChild(new Spacer(1));
	box.addChild(new Text(chalk.bold("bold") + " text", 0, 0));
	take(box.render(w));
	take(new VStack([new Text("top", 0, 0), new Spacer(1), new Text("bottom line", 0, 0)]).render(w));
	take(new HStack([new Text("left column text", 0, 0), new Text("right side", 0, 0)]).render(w + 10));
	const sl = new SelectList(items, 3, selectTheme);
	sl.onSelect = (it: SelectItem) => { picked = it.value; };
	take(sl.render(w + 20));
	sl.handleInput("\x1b[B");
	sl.handleInput("\x1b[B");
	take(sl.render(w + 20));
	sl.setFilter(r % 2 ? "ta" : "e");
	take(sl.render(w + 10));
	sl.handleInput("\r");
	const input = new Input();
	input.focused = true;
	for (const ch of "hello world") input.handleInput(ch);
	input.handleInput("\x1b[D");
	input.handleInput("X");
	take(input.render(w + 10));
	chars += input.getValue().length;
	const md = new Markdown(mdSource, 1, 0, mdTheme);
	take(md.render(w + 20));
	take(md.render(w + 4));
}
console.log("rounds", ROUNDS, "lines", lines, "width", width, "chars", chars, "picked", picked);
