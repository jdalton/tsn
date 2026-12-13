// Node's argument validators (lib/internal/validators.js) for the v2 built-in modules.
import { invalidArgType } from "./errors.ts";

export function validateString(value: unknown, name: string): void {
  if (typeof value !== "string") throw invalidArgType(name, "string", value);
}

export function validateNumber(value: unknown, name: string): void {
  if (typeof value !== "number") throw invalidArgType(name, "number", value);
}

export function validateBoolean(value: unknown, name: string): void {
  if (typeof value !== "boolean") throw invalidArgType(name, "boolean", value);
}

export function validateFunction(value: unknown, name: string): void {
  if (typeof value !== "function") throw invalidArgType(name, "function", value);
}

// validateObject with Node's default options (null and arrays rejected, functions rejected)
export function validateObject(value: unknown, name: string): void {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw invalidArgType(name, "object", value);
}
