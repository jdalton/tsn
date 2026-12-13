export const PREFIX = "xn--";
export function Encode(value: string): string {
	return PREFIX + value.toLowerCase();
}
export function Decode(value: string): string {
	return value.startsWith(PREFIX) ? value.slice(PREFIX.length).toUpperCase() : value;
}
export class Label {
	readonly text: string;
	constructor(text: string) {
		this.text = text;
	}
	show(): string {
		return `<${this.text}>`;
	}
}
export type Kind = "ace" | "plain";
