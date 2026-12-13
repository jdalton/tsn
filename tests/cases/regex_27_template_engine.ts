// Test the replace callback with Map and closures: a small template engine supporting default values, filters, and counting unknown variables.
function render(tpl: string, vars: Map<string, string>): string {
  let missing = 0;
  const out = tpl.replace(/\{\{\s*(\w+)\s*(?:\|\s*(\w+))?\s*(?:\?\?\s*"([^"]*)")?\s*\}\}/g, (whole: string, name: string, filter: string | undefined, dflt: string | undefined) => {
    let v = vars.get(name);
    if (v === undefined) {
      if (dflt === undefined) {
        missing++;
        return whole;
      }
      v = dflt;
    }
    if (filter === "upper") return v.toUpperCase();
    if (filter === "lower") return v.toLowerCase();
    if (filter === "len") return String(v.length);
    return v;
  });
  return missing > 0 ? out + ` [missing: ${missing}]` : out;
}

const vars = new Map<string, string>();
vars.set("user", "Chen Jing");
vars.set("plan", "Pro");
vars.set("city", "Shenzhen");

console.log(render("Hi {{user}}!", vars));
console.log(render("{{ user | upper }} is on the {{plan|lower}} plan ({{ plan | len }} chars).", vars));
console.log(render("Team: {{team ?? \"none\"}}, city: {{ city ?? \"unknown\" }}.", vars));
console.log(render("{{nope}} and {{ also_nope | upper }} but {{user}}", vars));
console.log(render("no placeholders { {here} }", vars));
console.log(render("{{user|len}}{{plan|len}}{{x ?? \"\"}}|", vars));

// The ${name} style in template strings.
const env = new Map<string, string>();
env.set("HOME", "/home/chen");
env.set("USER", "chen");
const expanded = "cd ${HOME}/src && echo $USER ${USER} ${UNDEFINED}".replace(/\$\{(\w+)\}|\$(\w+)/g, (m: string, a: string | undefined, b: string | undefined) => env.get(a ?? b ?? "") ?? "");
console.log(expanded);
