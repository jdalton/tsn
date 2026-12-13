// openai's client.ts `promise.withResponse = async () => …` on an APIPromise: an async method replaced on the instance by an async
// arrow whose Promise value has another representation than the method's; the method returns a view of the replacement's Promise.
interface Resp {
  status: number;
}
class Req<T> {
  data: T;
  constructor(data: T) {
    this.data = data;
  }
  async withResponse(): Promise<{ data: T; response: Resp; request_id: string | null }> {
    return { data: this.data, response: { status: 200 }, request_id: null };
  }
}
async function main(): Promise<void> {
  const p = new Req<number[]>([1, 2]);
  const r1 = await p.withResponse();
  console.log(r1.data.length, r1.response.status, r1.request_id);
  const q = new Req<number[]>([3]);
  const inner = new Req<number[]>([4, 5, 6]);
  q.withResponse = async () => {
    const r = await inner.withResponse();
    return { ...r, request_id: "rid" };
  };
  const r2 = await q.withResponse();
  console.log(r2.data.length, r2.response.status, r2.request_id);
}
main();
