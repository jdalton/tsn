// Declarations only (like typebox's decl/*.d.mts): a class that exists only as a type at runtime.
export declare class Builder<T extends object, U> {
	private readonly t;
	constructor(t: T);
	Build(u: U): T;
}
export declare function make(n: number): string;
export type Kind = "a" | "b";
