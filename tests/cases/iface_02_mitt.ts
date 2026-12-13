// mitt 3.0.1's src/index.ts as-is, plus the 10 scenarios from main.ts combined: the interface has overloaded methods, the implementation is an object literal with generic methods,
// the event name is a symbol, the value list is a union of two array kinds... this is the most complete regression for the several changes in this round.
type EventType = string | symbol;

// An event handler can take an optional event argument
// and should not return a value
type Handler<T = unknown> = (event: T) => void;
type WildcardHandler<T = Record<string, unknown>> = (
	type: keyof T,
	event: T[keyof T]
) => void;

// An array of all currently registered event handlers for a type
type EventHandlerList<T = unknown> = Array<Handler<T>>;
type WildCardEventHandlerList<T = Record<string, unknown>> = Array<
	WildcardHandler<T>
>;

// A map of event types and their corresponding event handlers.
type EventHandlerMap<Events extends Record<EventType, unknown>> = Map<
	keyof Events | '*',
	EventHandlerList<Events[keyof Events]> | WildCardEventHandlerList<Events>
>;

interface Emitter<Events extends Record<EventType, unknown>> {
	all: EventHandlerMap<Events>;

	on<Key extends keyof Events>(type: Key, handler: Handler<Events[Key]>): void;
	on(type: '*', handler: WildcardHandler<Events>): void;

	off<Key extends keyof Events>(
		type: Key,
		handler?: Handler<Events[Key]>
	): void;
	off(type: '*', handler: WildcardHandler<Events>): void;

	emit<Key extends keyof Events>(type: Key, event: Events[Key]): void;
	emit<Key extends keyof Events>(
		type: undefined extends Events[Key] ? Key : never
	): void;
}

/**
 * Mitt: Tiny (~200b) functional event emitter / pubsub.
 * @name mitt
 * @returns {Mitt}
 */
function mitt<Events extends Record<EventType, unknown>>(
	all?: EventHandlerMap<Events>
): Emitter<Events> {
	type GenericEventHandler =
		| Handler<Events[keyof Events]>
		| WildcardHandler<Events>;
	all = all || new Map();

	return {
		/**
		 * A Map of event names to registered handler functions.
		 */
		all,

		/**
		 * Register an event handler for the given type.
		 * @param {string|symbol} type Type of event to listen for, or `'*'` for all events
		 * @param {Function} handler Function to call in response to given event
		 * @memberOf mitt
		 */
		on<Key extends keyof Events>(type: Key, handler: GenericEventHandler) {
			const handlers: Array<GenericEventHandler> | undefined = all!.get(type);
			if (handlers) {
				handlers.push(handler);
			} else {
				all!.set(type, [handler] as EventHandlerList<Events[keyof Events]>);
			}
		},

		/**
		 * Remove an event handler for the given type.
		 * If `handler` is omitted, all handlers of the given type are removed.
		 * @param {string|symbol} type Type of event to unregister `handler` from (`'*'` to remove a wildcard handler)
		 * @param {Function} [handler] Handler function to remove
		 * @memberOf mitt
		 */
		off<Key extends keyof Events>(type: Key, handler?: GenericEventHandler) {
			const handlers: Array<GenericEventHandler> | undefined = all!.get(type);
			if (handlers) {
				if (handler) {
					handlers.splice(handlers.indexOf(handler) >>> 0, 1);
				} else {
					all!.set(type, []);
				}
			}
		},

		/**
		 * Invoke all handlers for the given type.
		 * If present, `'*'` handlers are invoked after type-matched handlers.
		 *
		 * Note: Manually firing '*' handlers is not supported.
		 *
		 * @param {string|symbol} type The event type to invoke
		 * @param {Any} [evt] Any value (object is recommended and powerful), passed to each handler
		 * @memberOf mitt
		 */
		emit<Key extends keyof Events>(type: Key, evt?: Events[Key]) {
			let handlers = all!.get(type);
			if (handlers) {
				(handlers as EventHandlerList<Events[keyof Events]>)
					.slice()
					.map((handler) => {
						handler(evt!);
					});
			}

			handlers = all!.get('*');
			if (handlers) {
				(handlers as WildCardEventHandlerList<Events>)
					.slice()
					.map((handler) => {
						handler(type, evt!);
					});
			}
		}
	};
}


// 1. Basic on / emit
type Events = {
  foo: number;
  bar: string;
  baz: undefined;
  list: number[];
};

const e = mitt<Events>();
const log: string[] = [];
e.on("foo", (n) => log.push("foo:" + n));
e.on("bar", (s) => log.push("bar:" + s));
e.on("baz", () => log.push("baz"));
e.on("list", (xs) => log.push("list:" + xs.join(",")));
e.emit("foo", 1);
e.emit("foo", 2);
e.emit("bar", "hello");
e.emit("baz");
e.emit("list", [3, 1, 2]);
console.log("basic", JSON.stringify(log));

// 2. Multiple handlers + wildcard
const e2 = mitt<Events>();
const order: string[] = [];
const h1 = (n: number) => order.push("h1:" + n);
const h3 = (n: number) => order.push("h3:" + n);
e2.on("foo", h1);
e2.on("foo", h3);
e2.on("*", (type, evt) => order.push("star:" + String(type) + ":" + JSON.stringify(evt)));
e2.emit("foo", 7);
e2.emit("bar", "x");
console.log("wildcard", JSON.stringify(order));

// 3. off: delete one / delete all / delete a non-existent one
const e3 = mitt<Events>();
const trace: string[] = [];
const a = (n: number) => trace.push("a" + n);
const b = (n: number) => trace.push("b" + n);
e3.on("foo", a);
e3.on("foo", b);
e3.emit("foo", 1);
e3.off("foo", a);
e3.emit("foo", 2);
e3.off("foo");
e3.emit("foo", 3);
e3.off("foo", b); // Already cleared, no effect
e3.off("bar"); // Never registered
console.log("off", JSON.stringify(trace));

// 4. off on a handler that was never registered (indexOf = -1, turned into a huge index by >>> 0, so splice leaves the array untouched)
const e4 = mitt<Events>();
const t4: string[] = [];
const only = (n: number) => t4.push("only" + n);
e4.on("foo", only);
e4.off("foo", (n: number) => t4.push("other" + n));
e4.emit("foo", 5);
console.log("off-missing", JSON.stringify(t4));

// 5. Registering/unregistering during emit (.slice() semantics: the current pass is unaffected)
const e5 = mitt<Events>();
const t5: string[] = [];
const late = (n: number) => t5.push("late" + n);
const killer = (n: number) => {
  t5.push("killer" + n);
  e5.off("foo", late);
  e5.on("foo", (m) => t5.push("added" + m));
};
e5.on("foo", killer);
e5.on("foo", late);
e5.emit("foo", 1);
e5.emit("foo", 2);
e5.emit("foo", 3);
console.log("mutate", JSON.stringify(t5));

// 6. The wildcard can also be off'd / the wildcard receives the type name it emits
const e6 = mitt<Events>();
const t6: string[] = [];
const star = (type: "foo" | "bar" | "baz" | "list" | "*", evt: unknown) => {
  t6.push("s:" + String(type) + "=" + JSON.stringify(evt));
};
e6.on("*", star);
e6.emit("foo", 10);
e6.off("*", star);
e6.emit("foo", 11);
e6.emit("bar", "z");
console.log("star-off", JSON.stringify(t6));

// 7. Passing in a ready-made handler map (.all is readable and can be preset externally)
const preset: EventHandlerMap<Events> = new Map();
const e7 = mitt<Events>(preset);
const t7: string[] = [];
e7.on("bar", (s) => t7.push("p" + s));
e7.emit("bar", "q");
console.log("all-size", e7.all.size, JSON.stringify(t7));

// 8. Registering the same handler twice -> it is called twice; deleting once removes only the first one
const e8 = mitt<Events>();
let count = 0;
const dup = () => { count++; };
e8.on("baz", dup);
e8.on("baz", dup);
e8.emit("baz");
const after2 = count;
e8.off("baz", dup);
e8.emit("baz");
console.log("dup", after2, count);

// 9. symbol event names (EventType = string | symbol)
const sym = Symbol("symEvent");
type SymEvents = { [sym]: number; foo: string };
const e9 = mitt<SymEvents>();
const t9: string[] = [];
e9.on(sym, (n) => t9.push("sym" + n));
e9.on("foo", (s) => t9.push("foo" + s));
e9.emit(sym, 42);
e9.emit("foo", "F");
console.log("symbol", JSON.stringify(t9), e9.all.size);

// 10. Empty emit + many handlers (stable counting)
const e10 = mitt<Events>();
let sum = 0;
for (let i = 0; i < 50; i++) {
  e10.on("foo", (n) => { sum += n + i; });
}
e10.emit("foo", 1);
console.log("many", sum);
