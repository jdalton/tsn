// Transfer module: validates account state, balance, amount bounds and the payee; on success it posts to both accounts and writes the ledger entry.
import type { Account } from "./account.ts";
import { MAX_TRANSFER_CENTS, MIN_TRANSFER_CENTS, formatMoney } from "./account.ts";
import type { Ledger } from "./ledger.ts";

export interface TransferOutcome {
  ok: boolean;
  reason: string;
  seq: number;
}

export function validateTransfer(from: Account, to: Account, amountCents: number): string {
  if (from.id === to.id) return "不能转给自己";
  if (amountCents < MIN_TRANSFER_CENTS) return "低于单笔下限 " + formatMoney(MIN_TRANSFER_CENTS);
  if (amountCents > MAX_TRANSFER_CENTS) return "超过单笔上限 " + formatMoney(MAX_TRANSFER_CENTS);
  if (from.frozen) return "付款账户已冻结";
  if (to.frozen) return "收款账户已冻结";
  if (from.balanceCents < amountCents) return "余额不足";
  return "";
}

export function transfer(from: Account, to: Account, amountCents: number, memo: string, ledger: Ledger): TransferOutcome {
  const reason = validateTransfer(from, to, amountCents);
  if (reason.length > 0) {
    const entry = ledger.record(from.id, to.id, amountCents, false, reason);
    return { ok: false, reason, seq: entry.seq };
  }
  const taken = from.withdraw(amountCents);
  if (!taken) {
    const entry = ledger.record(from.id, to.id, amountCents, false, "扣款失败");
    return { ok: false, reason: "扣款失败", seq: entry.seq };
  }
  const added = to.deposit(amountCents);
  if (!added) {
    from.deposit(amountCents);
    const entry = ledger.record(from.id, to.id, amountCents, false, "入账失败已回滚");
    return { ok: false, reason: "入账失败已回滚", seq: entry.seq };
  }
  const entry = ledger.record(from.id, to.id, amountCents, true, memo);
  return { ok: true, reason: "", seq: entry.seq };
}
