// Tests nested objects: derive startup parameters from the service and database sub-objects of the app config.
interface ServerConfig {
  host: string;
  port: number;
  tls: boolean;
}

interface DbConfig {
  host: string;
  port: number;
  name: string;
  maxPool: number;
}

interface AppConfig {
  name: string;
  env: string;
  server: ServerConfig;
  db: DbConfig;
  retries: number;
}

const config: AppConfig = {
  name: "billing",
  env: "prod",
  server: { host: "api.internal", port: 8080, tls: true },
  db: { host: "db.internal", port: 5432, name: "billing_prod", maxPool: 20 },
  retries: 3,
};

function endpoint(c: AppConfig): string {
  const scheme = c.server.tls ? "https" : "http";
  return scheme + "://" + c.server.host + ":" + c.server.port;
}

function dbUrl(c: AppConfig): string {
  return "postgres://" + c.db.host + ":" + c.db.port + "/" + c.db.name;
}

function poolBudget(c: AppConfig): number {
  return c.db.maxPool * c.retries;
}

function totalOpen(c: AppConfig): number {
  return c.server.port + c.db.port + c.retries;
}

const base = endpoint(config);
const db = dbUrl(config);
console.log("app " + config.name + " env " + config.env);
console.log("endpoint " + base);
console.log("database " + db);
console.log("budget " + poolBudget(config) + " portSum " + totalOpen(config));

const staging: AppConfig = {
  name: "billing",
  env: "staging",
  server: { host: "staging.internal", port: 8081, tls: false },
  db: { host: "db.staging", port: 5433, name: "billing_stage", maxPool: 5 },
  retries: 1,
};
const stagingBase = endpoint(staging);
const stagingBudget = poolBudget(staging);
console.log("staging " + stagingBase + " budget " + stagingBudget + " tls " + staging.server.tls);
