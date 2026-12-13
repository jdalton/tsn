// Test instanceof: dispatch by event subtype and tally the order flow.
class DomainEvent {
  id: number;
  minute: number;

  constructor(id: number, minute: number) {
    this.id = id;
    this.minute = minute;
  }
}

class OrderPlaced extends DomainEvent {
  amount: number;

  constructor(id: number, minute: number, amount: number) {
    super(id, minute);
    this.amount = amount;
  }
}

class PaymentTaken extends DomainEvent {
  amount: number;
  method: string;

  constructor(id: number, minute: number, amount: number, method: string) {
    super(id, minute);
    this.amount = amount;
    this.method = method;
  }
}

class OrderCancelled extends DomainEvent {
  reasonCode: number;

  constructor(id: number, minute: number, reasonCode: number) {
    super(id, minute);
    this.reasonCode = reasonCode;
  }
}

const events: DomainEvent[] = [];
for (let i = 0; i < 24; i++) {
  if (i % 3 === 0) events.push(new OrderPlaced(i, i * 2, 300 + i * 11));
  else if (i % 3 === 1) events.push(new PaymentTaken(i, i * 2 + 1, 250 + i * 7, i % 2 === 0 ? "card" : "cash"));
  else events.push(new OrderCancelled(i, i * 2 + 1, (i % 5) + 1));
}
let placed = 0;
let paid = 0;
let cancelled = 0;
let placedAmount = 0;
let paidAmount = 0;
let cardAmount = 0;
let lastMinute = 0;
for (const ev of events) {
  if (ev instanceof OrderPlaced) {
    placed += 1;
    placedAmount += ev.amount;
  } else if (ev instanceof PaymentTaken) {
    paid += 1;
    paidAmount += ev.amount;
    if (ev.method === "card") cardAmount += ev.amount;
  } else if (ev instanceof OrderCancelled) {
    cancelled += 1;
  }
  if (ev instanceof PaymentTaken && ev.minute > lastMinute) lastMinute = ev.minute;
}
console.log("placed", placed, placedAmount);
console.log("paid", paid, paidAmount, "card", cardAmount);
console.log("cancelled", cancelled, "lastPayMinute", lastMinute);
console.log("allEvents", events.length, "isDomain", events[0] instanceof DomainEvent);
