// Tests nested destructuring: extract host, port, and database name from a multi-level config and build a connection string.
interface ServerPart {
  host: string;
  port: number;
  tls: boolean;
}

interface DbPart {
  host: string;
  name: string;
  pool: number;
}

interface EnvConfig {
  env: string;
  server: ServerPart;
  db: DbPart;
}

const configs: EnvConfig[] = [
  {
    env: "prod",
    server: { host: "api.prod", port: 443, tls: true },
    db: { host: "db.prod", name: "app", pool: 40 },
  },
  {
    env: "stage",
    server: { host: "api.stage", port: 8080, tls: false },
    db: { host: "db.stage", name: "app_stage", pool: 10 },
  },
];

let poolTotal = 0;
let secure = 0;
for (const cfg of configs) {
  const { env, server: { host, port, tls }, db: { host: dbHost, name, pool } } = cfg;
  poolTotal += pool;
  if (tls) secure++;
  console.log("env " + env + " api " + host + ":" + port + " db " + dbHost + "/" + name + " pool " + pool);
}

const prod = configs[0];
const { server: { host: prodHost, port: prodPort }, db: { name: prodDb } } = prod;
console.log("prod " + prodHost + " " + prodPort + " " + prodDb);
console.log("pools " + poolTotal + " secure " + secure + " envs " + configs.length);
console.log("https " + (configs[0].server.tls ? "on" : "off") + " " + (configs[1].server.tls ? "on" : "off"));
