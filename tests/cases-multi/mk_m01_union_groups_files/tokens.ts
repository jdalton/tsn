export interface Cell { text: string; tokens: Token[] }
export interface Table { type: "table"; raw: string; header: Cell[]; rows: Cell[][] }
export interface Text { type: "text"; raw: string; text: string }
export interface Space { type: "space"; raw: string }
export type Token = Table | Text | Space;
