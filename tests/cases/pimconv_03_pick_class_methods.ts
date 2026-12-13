// pi mermaid.ts: `type MermaidTheme = Pick<Theme, "fg" | "getFgAnsi">`, an optional field of that type filled with a Theme class instance
class Theme {
  name: string;
  private colors: Map<string, string>;
  constructor(name: string) {
    this.name = name;
    this.colors = new Map([["accent", "1"], ["muted", "2"]]);
  }
  fg(color: string, text: string): string {
    return `<${this.colors.get(color) ?? "?"}>${text}</>`;
  }
  getFgAnsi(color: string): string {
    return "\x1b[3" + (this.colors.get(color) ?? "9") + "m";
  }
  rename(n: string): void { this.name = n; }
}
type MiniTheme = Pick<Theme, "fg" | "getFgAnsi">;
interface Options { getMode: () => string; theme?: MiniTheme }

function make(options: Options): (s: string) => string {
  return (s) => {
    const t = options.theme;
    if (!t) return options.getMode() + ":" + s;
    return options.getMode() + ":" + t.fg("accent", s) + JSON.stringify(t.getFgAnsi("muted"));
  };
}

const theme = new Theme("dark");
const a = make({ getMode: () => "on", theme });
const b = make({ getMode: () => "off" });
console.log(a("x"), b("y"));
theme.rename("light");
const direct: MiniTheme = theme;
console.log(direct.fg("muted", "z"), theme.name);
