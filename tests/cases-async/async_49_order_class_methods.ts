// Tests the enter/exit order of multiple async methods in a class awaiting each other: handle calls validate, load, save in sequence.
interface ServiceRow {
  id: string;
  units: number;
}

let svcSeq = 0;
const svcTrail: string[] = [];

function svcMark(text: string): void {
  svcSeq++;
  svcTrail.push(svcSeq + " " + text);
  console.log("步骤 " + svcSeq + " " + text);
}

function svcWait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

class OrderService {
  private readonly rows: Map<string, ServiceRow> = new Map<string, ServiceRow>();
  private saved = 0;
  private rejected = 0;

  constructor(rows: ServiceRow[]) {
    for (const row of rows) {
      this.rows.set(row.id, row);
    }
  }

  async validate(id: string): Promise<boolean> {
    svcMark("validate 进入 " + id);
    await svcWait(0);
    svcMark("validate 的 await 返回 " + id);
    const ok = this.rows.has(id);
    svcMark("validate 退出 " + id + " 结果 " + ok);
    return ok;
  }

  async load(id: string): Promise<number> {
    svcMark("load 进入 " + id);
    await svcWait(0);
    svcMark("load 的 await 返回 " + id);
    const row = this.rows.get(id);
    const units = row === undefined ? 0 : row.units;
    svcMark("load 退出 " + id + " 数量 " + units);
    return units;
  }

  async save(id: string, amount: number): Promise<void> {
    svcMark("save 进入 " + id + " 金额 " + amount);
    await svcWait(0);
    svcMark("save 的 await 返回 " + id);
    this.saved += amount;
    svcMark("save 退出 " + id + " 累计 " + this.saved);
  }

  async handle(id: string): Promise<string> {
    svcMark("handle 进入 " + id);
    const ok = await this.validate(id);
    if (!ok) {
      this.rejected++;
      svcMark("handle 拒绝 " + id);
      return id + ":rejected";
    }
    const units = await this.load(id);
    await this.save(id, units * 7);
    svcMark("handle 退出 " + id);
    return id + ":ok";
  }

  summary(): string {
    return "已保存金额 " + this.saved + " 拒绝数 " + this.rejected;
  }
}

async function runServiceFlow(): Promise<void> {
  svcMark("main 同步开始");
  const service = new OrderService([
    { id: "K1", units: 3 },
    { id: "K2", units: 5 },
  ]);
  const ids: string[] = ["K1", "K2", "K9"];
  const results: string[] = [];
  for (const id of ids) {
    results.push(await service.handle(id));
  }
  svcMark("main 处理完毕");
  console.log("结果", results.join(","));
  console.log(service.summary());
  console.log("步骤总数", svcSeq);
  console.log("顺序", svcTrail.join(">"));
}

runServiceFlow();
