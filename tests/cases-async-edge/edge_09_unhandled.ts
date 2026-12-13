// Edge case: an unhandled rejection: once this round of microtasks finishes it errors out and exits (non-zero exit code), and later timers no longer run.
async function boom09(): Promise<number> {
  await Promise.resolve();
  throw new Error("nobody listens");
}

async function main09(): Promise<void> {
  console.log("start");
  setTimeout(() => {
    console.log("timer must not run");
  }, 5);
  const late = Promise.reject(new Error("handled later in the same turn"));
  await Promise.resolve();
  late.catch(() => {
    console.log("late handler ok");
  });
  boom09();
  console.log("after call");
}

main09();
