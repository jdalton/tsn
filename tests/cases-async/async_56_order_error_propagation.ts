// Tests error propagation through an async call chain: inner throw, middle wrapping, and each level's finally and entry catch are all numbered.
interface ErrorCase {
  name: string;
  failAt: number;
}

const errorTrace: string[] = [];

function errorMark(tag: string): void {
  errorTrace.push(tag);
  console.log("step", errorTrace.length, tag);
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function errorTick(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function leafLevel(failAt: number): Promise<number> {
  errorMark("leaf-enter");
  try {
    await errorTick(1);
    if (failAt === 3) {
      throw new Error("leaf-fail");
    }
    errorMark("leaf-ok");
    return 30;
  } finally {
    errorMark("leaf-finally");
  }
}

async function middleLevel(failAt: number): Promise<number> {
  errorMark("middle-enter");
  try {
    return await leafLevel(failAt);
  } catch (e) {
    errorMark("middle-catch:" + errorMessage(e));
    throw new Error("middle-wrap");
  } finally {
    errorMark("middle-finally");
  }
}

async function outerLevel(failAt: number): Promise<number> {
  errorMark("outer-enter");
  try {
    return await middleLevel(failAt);
  } finally {
    errorMark("outer-finally");
  }
}

async function errorMain(): Promise<void> {
  const cases: ErrorCase[] = [
    { name: "ok", failAt: 0 },
    { name: "leaf", failAt: 3 },
  ];
  for (const item of cases) {
    errorMark("case:" + item.name);
    try {
      const value = await outerLevel(item.failAt);
      errorMark("errorMain-ok:" + item.name + ":" + value);
    } catch (e) {
      errorMark("main-catch:" + item.name + ":" + errorMessage(e));
    }
  }
  console.log("trace " + errorTrace.join(">"));
  console.log("cases " + cases.length + " steps " + errorTrace.length);
}

errorMain();
