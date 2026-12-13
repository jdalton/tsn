// Test a three-level inheritance chain: connection base class, pooled connection, encrypted connection with super(...) and super.method() at each level.
class Connection {
  host: string;
  port: number;

  constructor(host: string, port: number) {
    this.host = host;
    this.port = port;
  }

  describe(): string {
    return this.host + ":" + this.port;
  }

  costPerHour(): number {
    return 10;
  }
}

class PooledConnection extends Connection {
  poolSize: number;

  constructor(host: string, port: number, poolSize: number) {
    super(host, port);
    this.poolSize = poolSize;
  }

  describe(): string {
    return "pool(" + super.describe() + "x" + this.poolSize + ")";
  }

  costPerHour(): number {
    return super.costPerHour() * this.poolSize;
  }
}

class EncryptedConnection extends PooledConnection {
  tls: boolean;
  cipher: string;

  constructor(host: string, port: number, poolSize: number, tls: boolean, cipher: string) {
    super(host, port, poolSize);
    this.tls = tls;
    this.cipher = cipher;
  }

  describe(): string {
    return super.describe() + "/" + (this.tls ? "tls" : "plain") + "-" + this.cipher;
  }

  costPerHour(): number {
    return super.costPerHour() + (this.tls ? 25 : 0) + this.cipher.length;
  }
}

const conns: Connection[] = [];
let hourly = 0;
for (let i = 0; i < 12; i++) {
  if (i % 3 === 0) conns.push(new Connection("db" + i + ".local", 5432 + i));
  else if (i % 3 === 1) conns.push(new PooledConnection("pool" + i + ".local", 6000 + i, (i % 5) + 1));
  else conns.push(new EncryptedConnection("sec" + i + ".local", 7000 + i, (i % 4) + 1, i % 2 === 0, "aes" + (i % 3)));
}
let pooled = 0;
let encrypted = 0;
let tlsCost = 0;
for (const c of conns) {
  hourly += c.costPerHour();
  if (c instanceof EncryptedConnection) {
    encrypted += 1;
    tlsCost += c.costPerHour();
  } else if (c instanceof PooledConnection) {
    pooled += 1;
  }
  console.log(c.describe(), c.costPerHour());
}
console.log("conns", conns.length, "pooled", pooled, "encrypted", encrypted);
console.log("hourly", hourly, "encryptedCost", tlsCost, "baseDescribes", conns[0].describe());
