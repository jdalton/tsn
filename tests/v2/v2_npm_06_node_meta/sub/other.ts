export function where(): string {
  return import.meta.url.split("/").slice(-2).join("/") + " " + import.meta.dirname.split("/").pop();
}
