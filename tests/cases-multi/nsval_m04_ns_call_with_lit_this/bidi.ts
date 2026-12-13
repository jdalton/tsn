import * as FormatPuny from "./puny.ts";

export function HasBidiChars(value: string): boolean {
	if (FormatPuny.IsAcePrefixed(value)) {
		try {
			return HasRightToLeftCharacters(FormatPuny.Decode(value.slice(4).toLowerCase()));
		} catch {
			return false;
		}
	}
	return HasRightToLeftCharacters(value);
}
export function HasRightToLeftCharacters(value: string): boolean {
	return value.includes("R");
}
