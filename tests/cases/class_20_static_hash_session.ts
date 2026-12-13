// Test static #private fields and instance #private methods: session numbering, heartbeat and online-count statistics.
class Session {
  static #created: number = 0;
  static #live: number = 0;

  #id: number;
  #user: string;
  #beats: number;
  #closed: boolean;

  constructor(user: string) {
    Session.#created += 1;
    Session.#live += 1;
    this.#id = Session.#created;
    this.#user = user;
    this.#beats = 0;
    this.#closed = false;
  }

  #ensureOpen(): boolean {
    return !this.#closed;
  }

  beat(): boolean {
    if (!this.#ensureOpen()) return false;
    this.#beats += 1;
    return true;
  }

  close(): boolean {
    if (!this.#ensureOpen()) return false;
    this.#closed = true;
    Session.#live -= 1;
    return true;
  }

  get id(): number { return this.#id; }
  get beats(): number { return this.#beats; }
  get open(): boolean { return !this.#closed; }
  get user(): string { return this.#user; }

  static get created(): number { return Session.#created; }
  static get live(): number { return Session.#live; }
}

const sessions: Session[] = [];
for (let i = 0; i < 10; i++) sessions.push(new Session("user" + (i % 4)));
let beats = 0;
let closed = 0;
for (let round = 0; round < 6; round++) {
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    if ((round + i) % 4 === 0) {
      if (s.close()) closed += 1;
    } else if (s.beat()) {
      beats += 1;
    }
  }
}
for (let i = 0; i < 5; i++) console.log("s" + sessions[i].id, sessions[i].user, sessions[i].beats, sessions[i].open);
console.log("created", Session.created, "live", Session.live, "closed", closed);
console.log("beats", beats, "sessions", sessions.length, "lastOpen", sessions[sessions.length - 1].open);
