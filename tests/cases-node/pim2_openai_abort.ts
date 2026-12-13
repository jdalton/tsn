// The openai SDK's internal/utils/abort.ts (upstream form: WeakRef / FinalizationRegistry reached through a structural view
// `globalThis as typeof globalThis & { WeakRef?: …; FinalizationRegistry?: … }`), plus a driver. Same output as Node. One change: the
// registry callback's parameter is annotated (`cleanup: AbortCallback`); with a library that declares FinalizationRegistry (here, and
// pi's ES2024) the checker types upstream's bare `(cleanup) =>` as unknown (the SDK itself is checked against ES2020).
type AbortCallback = () => void;
interface WeakReference<T> {
  deref: () => T | undefined;
}
type WeakAbortCallback = WeakReference<AbortCallback>;
interface AbortFinalizer {
  register: (target: AbortCallback, cleanup: AbortCallback, token: WeakAbortCallback) => void;
  unregister: (token: WeakAbortCallback) => boolean;
}

// Keep these optional runtime features out of the SDK's ES2020 type requirements.
// SAFETY: These host features are optional and checked before use; the structural view avoids requiring newer ambient library declarations.
const weakGlobals = globalThis as typeof globalThis & {
  WeakRef?: new <T extends object>(target: T) => WeakReference<T>;
  FinalizationRegistry?: new (cleanup: (value: AbortCallback) => void) => AbortFinalizer;
};
const finalizer =
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Weak references and finalizers are optional host capabilities, so probe them before constructing either.
  typeof weakGlobals.FinalizationRegistry === 'function'
    ? new weakGlobals.FinalizationRegistry((cleanup: AbortCallback) => {
        try {
          cleanup();
        } catch {
          // Caller-provided signal methods must not throw out of a GC callback.
        }
      })
    : undefined;
const callbackOwners = new WeakMap<object, Set<AbortCallback>>();
const subscriptions = new WeakMap<AbortSignal, { callbacks: Set<WeakAbortCallback>; abort: AbortCallback }>();

// This scope receives only a weak reference, so its closures cannot retain the callback.
function subscribeWeakly(signal: AbortSignal, reference: WeakAbortCallback, registry: AbortFinalizer) {
  let subscription = subscriptions.get(signal);
  if (!subscription) {
    const callbacks = new Set<WeakAbortCallback>();
    const abort = () => {
      subscriptions.delete(signal);
      for (const callback of callbacks) {
        registry.unregister(callback);
        callback.deref()?.();
      }
      callbacks.clear();
    };
    subscription = { callbacks, abort };
    signal.addEventListener('abort', abort, { once: true });
    subscriptions.set(signal, subscription);
  }
  const owner = subscription;
  owner.callbacks.add(reference);
  return () => {
    owner.callbacks.delete(reference);
    registry.unregister(reference);
    if (owner.callbacks.size === 0) {
      if (subscriptions.get(signal) === owner) {
        subscriptions.delete(signal);
      }
      signal.removeEventListener('abort', owner.abort);
    }
  };
}

// The listener must not retain the shared owner or its other request callbacks.
function releaseOnAbort(
  signal: AbortSignal,
  callbacks: WeakReference<Set<AbortCallback>>,
  abort: AbortCallback,
) {
  signal.addEventListener('abort', () => callbacks.deref()?.delete(abort), { once: true });
}

/** Keep cancellation alive until abort or collection of the response body or bodyless custom response. */
function retainRequestAbortCallback(
  // oxlint-disable-next-line anti-slop/no-object-parameters -- Abort callbacks are retained by any response-body or custom-response owner identity.
  owner: object,
  abort: AbortCallback,
  requestSignal: AbortSignal,
): void {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Weak references and finalizers are optional host capabilities, so probe them before constructing either.
  if (typeof weakGlobals.WeakRef === 'function' && finalizer && !requestSignal.aborted) {
    let callbacks = callbackOwners.get(owner);
    if (!callbacks) {
      callbacks = new Set();
      callbackOwners.set(owner, callbacks);
    }
    callbacks.add(abort);
    releaseOnAbort(requestSignal, new weakGlobals.WeakRef(callbacks), abort);
  }
}

/**
 * Share one caller listener without it retaining completed requests. Collection removes
 * weak subscriptions eventually; a live response body or custom response retains its callback.
 * Runtimes without weak references keep the existing listener-based behavior.
 */
function addRequestAbortListener(
  signal: AbortSignal,
  abort: AbortCallback,
  requestSignal: AbortSignal,
): AbortCallback {
  if (signal.aborted) {
    abort();
    return () => {
      // No listener was installed for an already aborted signal.
    };
  }
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Weak references and finalizers are optional host capabilities, so probe them before constructing either.
  if (typeof weakGlobals.WeakRef !== 'function' || !finalizer) {
    signal.addEventListener('abort', abort, { once: true });
    return () => signal.removeEventListener('abort', abort);
  }
  const reference = new weakGlobals.WeakRef(abort);
  const cleanup = subscribeWeakly(signal, reference, finalizer);
  finalizer.register(abort, cleanup, reference);
  retainRequestAbortCallback(requestSignal, abort, requestSignal);
  return cleanup;
}

const log: string[] = [];
// abort through the shared caller signal: the callback runs once, the listener is removed
const c1 = new AbortController();
const r1 = new AbortController();
addRequestAbortListener(c1.signal, () => log.push("a1"), r1.signal);
addRequestAbortListener(c1.signal, () => log.push("a2"), r1.signal);
c1.abort();
c1.abort();
console.log(log.join(","));
// cleanup before abort: nothing runs
log.length = 0;
const c2 = new AbortController();
const r2 = new AbortController();
const off = addRequestAbortListener(c2.signal, () => log.push("b1"), r2.signal);
const keep = addRequestAbortListener(c2.signal, () => log.push("b2"), r2.signal);
off();
c2.abort();
console.log(log.join(","), typeof keep);
// an already aborted signal: the callback runs at once
log.length = 0;
const c3 = new AbortController();
c3.abort();
const none = addRequestAbortListener(c3.signal, () => log.push("c1"), new AbortController().signal);
none();
console.log(log.join(","));
// retain on an owner, then abort the request signal
const r4 = new AbortController();
const owner = {};
retainRequestAbortCallback(owner, () => log.push("d1"), r4.signal);
r4.abort();
console.log(log.join(","), typeof finalizer);
