// Event type module: uses the kind field to distinguish click, key and scroll events, and agrees on a unified handling-result structure.
export interface ClickEvent {
  kind: "click";
  id: string;
  x: number;
  y: number;
}

export interface KeyEvent {
  kind: "key";
  id: string;
  code: string;
  repeat: boolean;
}

export interface ScrollEvent {
  kind: "scroll";
  id: string;
  delta: number;
}

export type UiEvent = ClickEvent | KeyEvent | ScrollEvent;

export interface HandleResult {
  tag: string;
  points: number;
  note: string;
}
