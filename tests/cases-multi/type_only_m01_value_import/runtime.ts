import { Cred } from "./cred.ts";
export interface RefreshResult { ok: boolean; count: number }
export class ModelRuntime {
  private n = 0;
  private readonly cred: Cred;
  constructor(readonly name: string) { this.cred = new Cred(name); }
  async refresh(options: { signal?: AbortSignal } = {}): Promise<RefreshResult> {
    this.n++;
    return { ok: !options.signal?.aborted, count: this.n + this.cred.get().length };
  }
  other(): string { return this.name; }
}
export function helper(r: ModelRuntime): string { return r.other(); }
