// Tests cross-file interface implementation and polymorphism: bank card and wallet each implement the same interface, and main settles uniformly with an array of the interface.
import type { PaymentMethod, Settlement } from "./types.ts";
import { CardPayment } from "./card.ts";
import { WalletPayment } from "./wallet.ts";

const methods: PaymentMethod[] = [
  new CardPayment("C001", "visa", 150000),
  new CardPayment("C002", "union", 40000),
  new WalletPayment("W100", 90000),
  new WalletPayment("W200", 5000),
];

const amounts: number[] = [1200, 8800, 25600, 64000];
const receipts: Settlement[] = [];
let rejected = 0;
let grossTotal = 0;
let feeTotal = 0;

for (const method of methods) {
  console.log("渠道", method.describe());
  for (const amount of amounts) {
    if (!method.canPay(amount)) {
      rejected += 1;
      console.log("  拒付", amount, method.describe());
      continue;
    }
    const receipt: Settlement = method.settle(amount);
    receipts.push(receipt);
    grossTotal += receipt.gross;
    feeTotal += receipt.fee;
    console.log(
      "  成功",
      receipt.gross,
      "手续费",
      receipt.fee,
      "净收",
      receipt.net,
      "|",
      receipt.note,
    );
  }
}

let walletReceipts = 0;
let cardReceipts = 0;
for (const receipt of receipts) {
  if (receipt.code.charAt(0) === "W") {
    walletReceipts += 1;
  } else {
    cardReceipts += 1;
  }
}

console.log("渠道数", methods.length, "结算笔数", receipts.length, "拒付", rejected);
console.log("银行卡笔数", cardReceipts, "钱包笔数", walletReceipts);
console.log("本金合计", grossTotal, "手续费合计", feeTotal, "净收合计", grossTotal - feeTotal);
