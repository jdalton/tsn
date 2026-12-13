// pi schema formats/index.ts: `const formats: Readonly<Record<string, FormatCheck>> = Object.freeze({ date: IsDate, "date-time": … })`
// (a fresh frozen literal of functions into a dictionary of one function type), read by a compiler class that compares the
// optional dictionary with undefined and with another one.
type FormatCheck = (value: string) => boolean;
function IsDate(value: string): boolean { return /^\d{4}-\d{2}-\d{2}$/.test(value); }
const IsEmail = (value: string): boolean => value.includes("@");
function IsUuid(value: string): boolean { return value.length === 36; }
export const formats: Readonly<Record<string, FormatCheck>> = Object.freeze({
	date: IsDate,
	"date-time": (v: string) => IsDate(v.slice(0, 10)),
	email: IsEmail,
	uuid: IsUuid,
});
class Compiler {
	private formats?: Readonly<Record<string, FormatCheck>>;
	constructor(formats?: Readonly<Record<string, FormatCheck>>) { this.formats = formats; }
	check(format: string, v: string): boolean | "unknown" {
		const f = this.formats !== undefined && Object.hasOwn(this.formats, format) ? this.formats[format] : undefined;
		return f === undefined ? "unknown" : f(v);
	}
	same(o: Compiler): boolean { return this.formats === o.formats; }
}
const c = new Compiler(formats);
const d = new Compiler({ date: IsDate });
console.log(c.check("date", "2024-01-02"), c.check("date-time", "2024-01-02T00:00"), c.check("email", "x"), c.check("nope", "x"));
console.log(c.same(new Compiler(formats)), c.same(d), Object.keys(formats).join(","));
// (writes to the frozen dictionary: tests/found/m2g/freeze_typed_dict_write.ts, open)
