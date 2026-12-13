# cases-async: async / Promise / concurrency comparison tests

Each test is a **single file**, and the usage is to run the same program twice and compare standard output:

1. Run `node --experimental-strip-types <file>.ts` to produce the reference output (stdout);
2. Compile this file into a native program with the compiler and run it, then compare stdout byte by byte with the reference output.

Like the single-file tests in `tests/cases/`, each file is a complete program entry point and needs no extra configuration beyond the tsconfig (`strict: true`, `target: es2022`).

## Conventions

- The first line of each file is a Chinese comment explaining what the test checks.
- Only `console.log` is used for output; objects and arrays are always built into a string first before printing, never relying on any implementation-dependent print format.
- Deterministic output: no time or random sources like `Date`, `Math.random`, `performance`, and no printing of floating-point mantissas.
- Delays only use `setTimeout` of 0–5 milliseconds, and the **order is determined by code logic**: either serial `await` (only one pending timer at a time), or concurrent timers whose delays are distinct and increasing; never relying on "which of two 0-millisecond timers fires first". Microtasks running before timers is guaranteed by the spec and can be relied on.
- No `any`; passes type checking under `strict` (`catch` variables are narrowed as `unknown`).
- Each file has been verified by running 20 consecutive times under Node 24 with completely identical output.

## Basics: async functions, await value extraction, Promise construction (4)

| File | What it tests |
| --- | --- |
| `async_01_await_arith_ledger.ts` | Tests serial await in async functions: post a day's account transactions one by one asynchronously, accumulate the balance, and settle fees. |
| `async_02_promise_resolve_values.ts` | Tests Promise.resolve wrapping numbers, strings, booleans, and arrays: load checkout configuration, and let a then chain pass return values all the way through. |
| `async_03_promise_reject_catch.ts` | Tests Promise.reject and catch recovery: a payment gateway deducts per transaction, the failed one is caught with try/catch, and a catch fallback suspends it in the ledger. |
| `async_04_new_promise_timeout_settle.ts` | Tests new Promise with setTimeout simulating async IO: serially read inventory snapshots of each shelf, accumulate differences, and find the largest shortage. |

## Promise combinators: all / allSettled / race / any (6)

| File | What it tests |
| --- | --- |
| `async_05_promise_all_sum.ts` | Tests Promise.all concurrent fetching: pull the daily-closing revenue of five branches at once, then total them up with the average and the top store. |
| `async_06_promise_all_fail_fast.ts` | Tests Promise.all fast failure: batch-import payment records, where one invalid amount rejects the whole, and count how many were posted before aborting. |
| `async_07_allsettled_report.ts` | Tests Promise.allSettled: request quotes from five suppliers in parallel, count successes and failures separately, and sum the valid quote amounts. |
| `async_08_race_channel.ts` | Tests Promise.race: three mirror sources respond with increasing 0/1/2 ms delays, the first to return wins, and the remaining results are then drained. |
| `async_09_any_first_ok.ts` | Tests Promise.any: two of three cache nodes fail to read, but as long as one succeeds the whole succeeds, returning the first successful data. |
| `async_10_any_all_fail.ts` | Tests Promise.any with all failures: all three payment channels reject, and the thrown AggregateError is recognized in catch and the failure details are tallied. |

## Error handling and finally cleanup in async (2)

| File | What it tests |
| --- | --- |
| `async_11_try_catch_await_error.ts` | Tests awaiting an async step that throws inside an async function: try/catch captures the error message, degrades gracefully, and continues the remaining batches. |
| `async_12_finally_cleanup_order.ts` | Tests the execution order of try/catch/finally in async: finally runs only after await, printing the numbered order of enter/success/cleanup and counting cleanups. |

## await in loops, async arrow functions (2)

| File | What it tests |
| --- | --- |
| `async_13_await_loop_totals.ts` | Tests awaiting one by one in a for loop to accumulate postings: print the subtotal right after each one completes, then total up the sum, average, and peak, all serial. |
| `async_14_async_arrow_pipeline.ts` | Tests a pipeline of async arrow functions: first map out a set of promises with increasing delays evaluated in parallel, then compose three async arrows to process each value in sequence. |

## Class async methods, microtask vs macrotask ordering (2)

| File | What it tests |
| --- | --- |
| `async_15_async_class_queue.ts` | Tests a class's async methods: a queue class enqueues with addTask, and drain() consumes serially, printing progress, accumulated amount, and average. |
| `async_16_microtask_before_timer.ts` | Tests microtask vs macrotask ordering: after synchronous code, Promise.then microtasks always run before setTimeout, with multi-level nesting numbered step by step and the full order printed. |

## for await and async generators (4)

| File | What it tests |
| --- | --- |
| `async_17_forawait_async_gen_pages.ts` | Tests an async generator yielding paged data: for await pulls page by page and accumulates item count, amount, and subtotal peak. |
| `async_18_forawait_async_gen_filter.ts` | Tests an async generator doing filtering and mapping: it awaits a small delay internally per item, and for await collects the ids and levels that pass the filter. |
| `async_19_async_gen_return_cleanup.ts` | Tests an async generator's finally: breaking mid-for-await triggers return(), printing the order of cleanup start/finish and counting cleanups. |
| `async_20_gen_manual_next.ts` | Tests a hand-written asyncIterator protocol: manual next() pulls pages on demand, builds a string to print the { value, done } fields, and demonstrates backpressure. |

## Cancellation: AbortController (3)

| File | What it tests |
| --- | --- |
| `async_21_abort_controller_task.ts` | Tests AbortController cancelling a long task simulated with setTimeout: after aborting mid-way the task returns early, compared with a task that runs to completion. |
| `async_22_abort_reason_kinds.ts` | Tests distinguishing cancellation reasons in abort(reason): cancels tasks with a string and an Error separately, narrowing signal.reason's type and printing different messages. |
| `async_23_abort_listener_cleanup.ts` | Tests multiple tasks sharing one signal's abort listener: callbacks fire in registration order, counting the number and order of firings, and demonstrating cleanup of listeners for completed tasks. |

## Retry and fallback (2)

| File | What it tests |
| --- | --- |
| `async_24_retry_until_success.ts` | Tests retrying until success: an async fetch step that fails by call count, printing each attempt and getting the result within a limited number of tries. |
| `async_25_retry_give_up.ts` | Tests the fallback after retries are exhausted: an async submit keeps failing, and after reaching the limit it returns the fallback result and counts failures. |

## Concurrency control: serial consumption, batched concurrent mapping (2)

| File | What it tests |
| --- | --- |
| `async_26_serial_batch_worker.ts` | Tests a serial batch worker: takes items one by one from a queue and awaits processing each, printing each status plus accumulated count and amount. |
| `async_27_parallel_map_limit.ts` | Tests batched concurrent mapping: each batch is processed in parallel with Promise.all, with increasing delays within a batch, printing each batch's results and time-independent summary statistics. |

## then / catch / finally chains (2)

| File | What it tests |
| --- | --- |
| `async_28_promise_chain_then.ts` | Tests a pure .then chain: return values pass down level by level, promises returned in the chain are automatically unwrapped, and the result is summed up into a quote text. |
| `async_29_promise_catch_recover.ts` | Tests continuing a .then chain after .catch recovery, mixed with finally: shows the recovered value passing down and finally not changing the chain's value. |

## Pipelines and async business mini-programs (11)

| File | What it tests |
| --- | --- |
| `async_30_async_pipeline_stages.ts` | Tests a multi-stage async pipeline: orders are validated, then priced, then summarized, passing typed intermediate results between stages. |
| `async_31_async_accounts_report.ts` | Tests transfer validation after awaiting balance reads per account: serial reads, balance checks, applying transfers, and outputting a summary report. |
| `async_32_async_inventory_sync.ts` | Tests Promise.allSettled concurrent reads of multiple warehouses: merging stock by SKU, reporting shortages, and counting offline warehouses. |
| `async_33_async_reader_aggregate.ts` | Tests simulated chunked text reading: each chunk is awaited and concatenated, counting words, lines, and the longest line's content. |
| `async_34_async_rate_limiter.ts` | Tests a rate limiter based on logical window counting: requests are submitted with serial await, and excess within a window is queued until the next window. |
| `async_35_async_scheduler_batches.ts` | Tests scheduling async tasks in batches by priority: each batch is processed with Promise.all, printing batch contents and accumulated workload. |
| `async_36_async_error_stats.ts` | Tests error statistics for async tasks: a batch mixes in failures, each is handled with try/catch, and counts are bucketed by error type. |
| `async_37_async_handler_chain.ts` | Tests a middleware-style async handler chain: each handler can short-circuit or await next(), printing the path the request actually took. |
| `async_38_async_reduce_acc.ts` | Tests serial reduction of async reads with reduce: the accumulator awaits the next item, finally computing total, maximum, and average. |
| `async_39_async_foreach_serial.ts` | Tests the difference between manual serial forEach and firing everything first: prints the start, completion order, and results of the two patterns. |
| `async_40_async_memo_cache.ts` | Tests async memoization caching: the same id reuses the same promise, counting hits, misses, and real load counts. |

## Execution-order special topic (every step numbered, full trace printed at the end) (18)

| File | What it tests |
| --- | --- |
| `async_41_order_basic_steps.ts` | Tests the most basic async execution order: synchronous sections, before/after await, then callbacks, and the main flow continuing after the function returns. |
| `async_42_order_await_calls.ts` | Tests the enter/exit order of awaiting several async function calls in sequence: each layer awaits one more layer inside. |
| `async_43_order_promise_ctor.ts` | Tests the executor of new Promise running synchronously and then only entering the microtask queue after resolve. |
| `async_44_order_micro_timer.ts` | Tests microtask vs setTimeout ordering: synchronous sections, multiple thens in registration order, timers and thens nested inside timers. |
| `async_45_order_all_interleave.ts` | Tests the start and completion order of multiple tasks inside Promise.all: delays increase, so completion order is determined by the values. |
| `async_46_order_serial_parallel.ts` | Tests the execution-order contrast between serial await and Promise.all concurrency: both traces can be determined in advance. |
| `async_47_order_try_finally.ts` | Tests the ordering of try/catch/finally in async: throw, catch, finally, and await inside finally. |
| `async_48_order_nested_async.ts` | Tests the enter/exit order of three-level nested async calls: each level awaits, and output expands and unwinds like a call stack. |
| `async_49_order_class_methods.ts` | Tests the enter/exit order of multiple async methods in a class awaiting each other: handle calls validate, load, and save in turn. |
| `async_50_order_generator.ts` | Tests for await consuming an async generator: the order of awaits inside the generator interleaves with the consumer's prints. |
| `async_51_order_race_any.ts` | Tests the start and completion order of Promise.race and Promise.any: concurrent tasks have increasing delays, and the first to complete is decided by the delay values. |
| `async_52_order_allsettled.ts` | Tests allSettled summarizing a batch of reconciliation tasks with increasing delays: print arrival order by completion, then summarize in original order. |
| `async_53_order_queue.ts` | Tests the order of a serial task queue: dequeue and process by id one at a time, print the id as each completes, and output the full trace once the queue is empty. |
| `async_54_order_two_phase.ts` | Tests the order of two-phase commit: the prepare phase is concurrent (increasing delays), and after all are ready the commit phase runs serially by participant id. |
| `async_55_order_then_chain.ts` | Tests a pure .then/.finally chain: each link prints its id, and after the last link returns the full trace is printed. |
| `async_56_order_error_propagation.ts` | Tests error propagation through an async call chain: the inner throw, the middle wrapping, each layer's finally, and the entry catch are all numbered. |
| `async_57_order_batch_scheduler.ts` | Tests a batch scheduler: requests are gathered into a batch, then processed concurrently within the batch (increasing delays), printing the id at the end of each batch. |
| `async_58_order_mixed_workflow.ts` | Tests sync, await, then, setTimeout, Promise.all, and for await mixed in one small business flow: every node is numbered. |

## Integrated business (2)

| File | What it tests |
| --- | --- |
| `async_59_business_settlement.ts` | Tests day-end settlement: concurrently pull each channel's transactions (allSettled, increasing delays), settle successful channels serially, and tally error channels separately. |
| `async_60_business_migration.ts` | Tests data migration: an async generator reads in batches, converts concurrently within a batch (increasing delays), retries failures twice, and logic triggers cancellation of remaining batches. |

60 tests in total. Of these, `async_41`–`async_58` are dedicated "execution order" tests (18, each step prints an id and the full trace is printed at the end), and `async_16`, `async_39`, `async_45`, etc. also center on ordering.
