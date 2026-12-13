export function IsAcePrefixed(value: string): boolean {
	return value.startsWith("xn--");
}
export function Decode(value: string): string {
	if (value.length === 0) throw new Error("empty");
	return value.toUpperCase();
}
export function Encode(value: string): string {
	return "xn--" + value.toLowerCase();
}
