// Edge case: AbortController: listeners called immediately in registration order, once, duplicate registration, adding/removing listeners during dispatch, multiple aborts, default reason.
// Listeners added during dispatch: in Node, ones added by any listener other than the last one are invoked (late), while ones added by the last listener are not (tooLate).
const log16: string[] = [];

function describe16(reason: unknown): string {
  if (typeof reason === "string") return "string:" + reason;
  if (reason instanceof Error) return reason.name + ":" + reason.message;
  if (typeof reason === "number") return "number:" + reason;
  return "other";
}

function main16(): void {
  const c = new AbortController();
  const s = c.signal;
  const second = (): void => {
    log16.push("second");
  };
  const tooLate = (): void => {
    log16.push("too late (must not run)");
  };
  const late = (): void => {
    log16.push("late");
    s.addEventListener("abort", tooLate);
  };
  const removedLater = (): void => {
    log16.push("removed (must not run)");
  };
  s.addEventListener("abort", () => {
    log16.push("first");
    s.removeEventListener("abort", removedLater);
    s.addEventListener("abort", late);
  });
  s.addEventListener("abort", second);
  s.addEventListener("abort", second);
  s.addEventListener("abort", removedLater);
  s.addEventListener(
    "abort",
    () => {
      log16.push("once");
    },
    { once: true },
  );
  const gone = (): void => {
    log16.push("gone (must not run)");
  };
  s.addEventListener("abort", gone);
  s.removeEventListener("abort", gone);
  s.removeEventListener("abort", gone);
  s.addEventListener("abort", () => {
    log16.push("last registered");
  });
  log16.push("before " + s.aborted);
  c.abort();
  log16.push("after " + s.aborted);
  c.abort("again");
  log16.push(describe16(s.reason));
  console.log(log16.join(" | "));

  const withText = new AbortController();
  withText.abort("stop");
  const withError = new AbortController();
  withError.abort(new RangeError("too far"));
  const withNumber = new AbortController();
  withNumber.abort(42);
  console.log(describe16(withText.signal.reason), describe16(withError.signal.reason), describe16(withNumber.signal.reason));
  const fresh = new AbortController();
  console.log(fresh.signal.aborted, describe16(fresh.signal.reason), s.reason instanceof Error);
  try {
    fresh.signal.throwIfAborted();
    console.log("not aborted yet");
    withText.signal.throwIfAborted();
    console.log("unreachable");
  } catch (e) {
    console.log("thrown", describe16(e));
  }
}

main16();
