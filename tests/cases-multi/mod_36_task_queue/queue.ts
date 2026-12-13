// Queue module: implements a generic priority queue; higher priority dequeues first, and equal priorities use enqueue order (FIFO).
export interface QueueEntry<T> {
  value: T;
  priority: number;
  seq: number;
}

export class PriorityQueue<T> {
  entries: QueueEntry<T>[];
  nextSeq: number;

  constructor() {
    this.entries = [];
    this.nextSeq = 1;
  }

  enqueue(value: T, priority: number): void {
    this.entries.push({ value, priority, seq: this.nextSeq });
    this.nextSeq += 1;
  }

  dequeue(): T | null {
    if (this.entries.length === 0) return null;
    let bestIndex = 0;
    for (let i = 1; i < this.entries.length; i++) {
      const candidate = this.entries[i];
      const best = this.entries[bestIndex];
      if (candidate.priority > best.priority) {
        bestIndex = i;
      } else if (candidate.priority === best.priority && candidate.seq < best.seq) {
        bestIndex = i;
      }
    }
    const removed = this.entries.splice(bestIndex, 1);
    return removed[0].value;
  }

  peek(): T | null {
    if (this.entries.length === 0) return null;
    let bestIndex = 0;
    for (let i = 1; i < this.entries.length; i++) {
      const candidate = this.entries[i];
      const best = this.entries[bestIndex];
      if (candidate.priority > best.priority) bestIndex = i;
      else if (candidate.priority === best.priority && candidate.seq < best.seq) bestIndex = i;
    }
    return this.entries[bestIndex].value;
  }

  size(): number {
    return this.entries.length;
  }

  isEmpty(): boolean {
    return this.entries.length === 0;
  }

  drain(): T[] {
    const values: T[] = [];
    while (!this.isEmpty()) {
      const next = this.dequeue();
      if (next !== null) values.push(next);
    }
    return values;
  }
}
