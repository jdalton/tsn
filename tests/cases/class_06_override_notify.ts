// Test method overriding and polymorphism: different notification channels bill by their own rules and generate receipts.
class Notifier {
  name: string;
  sent: number;

  constructor(name: string) {
    this.name = name;
    this.sent = 0;
  }

  unitCost(): number { return 1; }
  channel(): string { return "generic"; }

  send(recipient: string, message: string): string {
    this.sent += 1;
    return this.channel() + "->" + recipient + ":" + message.length + "c";
  }

  charge(): number { return this.sent * this.unitCost(); }
}

class EmailNotifier extends Notifier {
  attachmentKb: number;

  constructor(attachmentKb: number) {
    super("email");
    this.attachmentKb = attachmentKb;
  }

  unitCost(): number { return 2 + Math.ceil(this.attachmentKb / 512); }
  channel(): string { return "email"; }
}

class SmsNotifier extends Notifier {
  segments: number;

  constructor(segments: number) {
    super("sms");
    this.segments = segments;
  }

  unitCost(): number { return this.segments * 3; }
  channel(): string { return "sms"; }
}

class PushNotifier extends Notifier {
  topic: string;

  constructor(topic: string) {
    super("push");
    this.topic = topic;
  }

  unitCost(): number { return 0; }
  channel(): string { return "push/" + this.topic; }
}

const channels: Notifier[] = [];
for (let i = 0; i < 9; i++) {
  if (i % 3 === 0) channels.push(new EmailNotifier(i * 300));
  else if (i % 3 === 1) channels.push(new SmsNotifier((i % 4) + 1));
  else channels.push(new PushNotifier("ops" + (i % 5)));
}
let totalCharge = 0;
for (let round = 0; round < 3; round++) {
  for (let c = 0; c < channels.length; c++) {
    const n = channels[c];
    console.log(n.send("u" + ((round * 7 + c) % 20), "notice-" + round + "-" + c));
  }
}
for (const n of channels) {
  totalCharge += n.charge();
  console.log(n.name, n.channel(), n.sent, n.charge());
}
console.log("charge", totalCharge, "sent", channels.length * 3, "channels", channels.length);
