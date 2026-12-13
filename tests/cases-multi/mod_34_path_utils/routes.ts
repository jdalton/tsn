// Route table module: centrally declares the business route templates and accessible roles; templates use the :name form for parameter segments.
export interface RouteDef {
  method: string;
  template: string;
  handler: string;
  roles: string[];
}

export const ROUTES: RouteDef[] = [
  { method: "GET", template: "/api/orders", handler: "listOrders", roles: ["user"] },
  { method: "GET", template: "/api/orders/:id", handler: "getOrder", roles: ["user"] },
  { method: "POST", template: "/api/orders/:id/items", handler: "addItem", roles: ["user"] },
  { method: "GET", template: "/api/users/:id/profile", handler: "getProfile", roles: ["user", "admin"] },
  { method: "DELETE", template: "/api/users/:id", handler: "deleteUser", roles: ["admin"] },
  { method: "GET", template: "/health", handler: "health", roles: [] },
];

export function routeKey(route: RouteDef): string {
  return route.method + " " + route.template;
}

export function routeCountByMethod(method: string): number {
  let count = 0;
  for (const route of ROUTES) {
    if (route.method === method) count += 1;
  }
  return count;
}
