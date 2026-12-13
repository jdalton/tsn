// A Record keyed by a tagged string (xstate's system: `_scheduledEvents: Record<ScheduledEventId, ScheduledEvent>`,
// ScheduledEventId = string & { __scheduledEventId: never }): a dictionary with string keys like Record<string, X>.
type Id = string & { __id: never }
type Ev = { name: string; delay: number }
const evs: Record<Id, Ev> = {}
const mk = (s: string) => s as Id
evs[mk('a')] = { name: 'x', delay: 1 }
evs[mk('b')] = { name: 'y', delay: 2 }
evs[mk('c')] = { name: 'z', delay: 3 }
delete evs[mk('a')]
for (const k in evs) console.log(k, evs[k as Id].name, evs[k as Id].delay)
console.log(Object.keys(evs).length, mk('a') in evs, evs[mk('q')] === undefined)
