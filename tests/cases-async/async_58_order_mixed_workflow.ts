// Tests sync, await, then, setTimeout, Promise.all and for await mixed into one small business flow: all nodes are numbered.
interface MixOrder {
  id: string;
  units: number;
  unitPrice: number;
}

interface MixBatch {
  index: number;
  orders: MixOrder[];
}

interface MixConverted {
  id: string;
  amount: number;
}

const mixBatches: MixBatch[] = [
  {
    index: 1,
    orders: [
      { id: "A1", units: 2, unitPrice: 300 },
      { id: "A2", units: 1, unitPrice: 500 },
      { id: "A3", units: 4, unitPrice: 120 },
    ],
  },
  {
    index: 2,
    orders: [
      { id: "B1", units: 3, unitPrice: 200 },
      { id: "B2", units: 2, unitPrice: 450 },
      { id: "B3", units: 1, unitPrice: 990 },
    ],
  },
];

const mixTrace: string[] = [];

function mixMark(tag: string): void {
  mixTrace.push(tag);
  console.log("step", mixTrace.length, tag);
}

function mixDelay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function loadMixProfile(): Promise<string> {
  return new Promise<string>((resolve) => {
    setTimeout(() => {
      resolve("会员-8");
    }, 1);
  });
}

function convertMixOrder(order: MixOrder, slot: number): Promise<MixConverted> {
  mixMark("convertMixOrder-launch:" + order.id + ":" + slot);
  return new Promise<MixConverted>((resolve) => {
    setTimeout(() => {
      resolve({ id: order.id, amount: order.units * order.unitPrice - slot });
    }, slot);
  });
}

async function* readMixBatches(): AsyncGenerator<MixBatch> {
  for (const batch of mixBatches) {
    await mixDelay(batch.index);
    mixMark("read-batch:" + batch.index);
    yield batch;
  }
}

async function mixedMain(): Promise<void> {
  mixMark("sync:init");
  const profile = loadMixProfile();
  const withProfile = profile.then((name) => {
    mixMark("then:profile:" + name);
    return name;
  });
  mixMark("sync:registered");
  const member = await withProfile;
  mixMark("await:profile:" + member);

  const pings: string[] = ["S1", "S2"];
  const flags = pings.map((id, slot) => {
    return new Promise<string>((resolve) => {
      setTimeout(() => {
        mixMark("timer:" + id);
        resolve(id);
      }, slot);
    });
  });
  const settled = await Promise.all(flags);
  mixMark("all:" + settled.join(","));

  let total = 0;
  for await (const batch of readMixBatches()) {
    const results = await Promise.all(batch.orders.map((order, slot) => convertMixOrder(order, slot)));
    const parts: string[] = [];
    for (const item of results) {
      total += item.amount;
      parts.push(item.id + "=" + item.amount);
      mixMark("converted:" + item.id);
    }
    mixMark("batch-done:" + batch.index + ":" + parts.join("+"));
  }
  mixMark("total:" + total);
  console.log("trace " + mixTrace.join(">"));
  console.log("steps " + mixTrace.length + " batches " + mixBatches.length + " total " + total + " member " + member);
}

mixedMain();
