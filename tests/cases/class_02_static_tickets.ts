// Test static properties and static methods: ticket number assignment, unclosed count and priority summary.
class Ticket {
  static nextId: number = 1000;
  static openCount: number = 0;
  static readonly prefix: string = "T";

  id: number;
  subject: string;
  priority: number;
  open: boolean;

  constructor(subject: string, priority: number) {
    this.id = Ticket.nextId;
    Ticket.nextId += 1;
    Ticket.openCount += 1;
    this.subject = subject;
    this.priority = priority;
    this.open = true;
  }

  code(): string {
    return Ticket.prefix + "-" + this.id;
  }

  close(): boolean {
    if (!this.open) {
      return false;
    }
    this.open = false;
    Ticket.openCount -= 1;
    return true;
  }

  raise(): void {
    if (this.priority < 5) {
      this.priority += 1;
    }
  }

  static reset(): void {
    Ticket.nextId = 1000;
    Ticket.openCount = 0;
  }

  static highestPriority(tickets: Ticket[]): number {
    let best = 0;
    for (const t of tickets) {
      if (t.priority > best) {
        best = t.priority;
      }
    }
    return best;
  }
}

const tickets: Ticket[] = [];
for (let i = 0; i < 12; i++) {
  tickets.push(new Ticket("job" + i, (i % 3) + 1));
}
for (let i = 0; i < tickets.length; i += 2) {
  tickets[i].close();
}
for (let i = 0; i < 5; i++) {
  tickets[i].raise();
}
let openNow = 0;
for (const t of tickets) {
  if (t.open) {
    openNow += 1;
  }
}
console.log("codes", tickets[0].code(), tickets[11].code());
console.log("open", Ticket.openCount, "counted", openNow, "next", Ticket.nextId);
console.log("highest", Ticket.highestPriority(tickets));
Ticket.reset();
console.log("after reset", Ticket.nextId, Ticket.openCount);
