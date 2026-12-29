lesson({
  id: 'retry-timeout', title: 'Retry with backoff and timeout', line: 'Call a flaky service safely: give up on slow calls, retry only what can work',
  idea: 'Wrap each call in a timeout, retry only temporary errors, wait longer each time with some chance added, and stop after a few tries.',
  stage: sketch({
    label: 'A call that fails twice, then works',
    map: ['code retry service', '. waits .'],
    boxes: { code: 'client:Your code', retry: ['service:retry()', 'Up to 4 tries, a timeout on each.'], service: ['service:Payment API', 'Answers 503 twice, then works.'], waits: ['cells:Waits =', 'Each wait is longer, with chance added.'] },
    wires: 'code-retry retry-service retry-waits',
    flows: [{ name: 'Use it', steps: [
      ['Try 1', '503: busy. That can pass, so wait and retry.', '!code>retry>service=charge', 'service bad 503; waits = 5'],
      ['Try 2', '503 again. Wait longer.', '!retry>service=charge', 'service bad 503; waits = 5 10'],
      ['Try 3 works', 'The same idempotency key every time, so it is one charge.', 'retry>service>retry>code=paid', 'service ok paid'],
      ['A 400 is different', 'The request is wrong. Trying again cannot help, so fail at once.', '!retry>code=400, no retry', 'waits = '],
    ] }],
  }),
  needs: ['Give up on one call after a timeout', 'Retry only errors that can pass, like 503 or a timeout', 'Wait longer before each retry, with random jitter', 'Stop after a maximum number of tries'],
  ask: ['Is the call safe to repeat? Is there an idempotency key?', 'Which errors count as temporary?', 'Is there a deadline for the whole request?', 'Do other layers also retry?'],
  classes: [
    ['HttpError', 'class', ['status: number'], [], 'Lets retry() see whether an error is worth retrying.'],
    ['withTimeout', 'function', ['work', 'ms'], ['returns the result or a 504 error'], 'A race between the work and a timer.'],
    ['retry', 'function', ['work', 'tries', 'baseMs', 'timeoutMs', 'random'], ['returns the result or the last error'], 'random is passed in, so tests are exact.'],
  ],
  why: [
    ['A timeout on every try', 'Without it, one hanging call blocks the caller for ever.'],
    ['Only some errors', 'Retrying a 400 or "not enough money" only adds load.'],
    ['Full jitter', 'A random wait between 0 and the limit spreads clients apart best.'],
    ['random passed in', 'The test uses a fixed number, so the output is always the same.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I restate it: a timeout per call, retries only for temporary errors, growing waits, a limit. I ask whether the call is safe to repeat.'],
      ['An error that carries a status', 'retry() must tell a 503 from a 400, so the error keeps its HTTP status.'],
      ['A timeout', 'Race the work against a timer. Whichever ends first wins. A late answer after the timeout is ignored.'],
      ['Which errors to retry', 'Timeouts, 429, 502 and 503 can pass. Everything else fails at once.'],
      ['The retry loop', 'Try. On a temporary error, wait a random time up to base times two to the power of the try, then try again. Stop at the limit.'],
      ['Try it', 'One call that fails twice, one that is too slow, one that is wrong. I say what each should print first.'],
    ],
    text: `//@ 1
// Problem: call a flaky service safely
// Each call gets a timeout. Only temporary errors are retried, with growing
// waits and random jitter, and we stop after a few tries.

//@ 2
// An error that keeps its HTTP status, so retry() can decide.
class HttpError extends Error {
  status: number;

  constructor(status: number) {
    super("HTTP " + status);
    this.status = status;
  }
}
//@ 3

// Waits a number of milliseconds.
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

// The work, or a 504 if it takes longer than ms. A late answer is ignored.
function withTimeout<T>(work: () => Promise<T>, ms: number): Promise<T> {
  const timer = sleep(ms).then(() => { throw new HttpError(504); });
  return Promise.race([work(), timer]);
}
//@ 4

// Timeouts and overload can pass. A bad request never will.
const temporary = (e: unknown) => e instanceof HttpError && [429, 502, 503, 504].includes(e.status);
//@ 5

// Tries up to "tries" times. Waits a random time up to baseMs * 2^attempt between tries.
async function retry<T>(work: () => Promise<T>, tries: number, baseMs: number, timeoutMs: number, random: () => number): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await withTimeout(work, timeoutMs);
    } catch (e) {
      if (attempt + 1 >= tries || !temporary(e)) throw e;
      await sleep(random() * baseMs * 2 ** attempt);
    }
  }
}
//@ 6

let calls = 0;

// Fails twice with 503, then works.
const flaky = async () => {
  calls++;
  if (calls < 3) throw new HttpError(503);
  return "paid";
};

// Answers far too late.
const slow = () => sleep(200).then(() => "late");

// The request itself is wrong.
const wrong = async () => { throw new HttpError(400); };

// A fixed "random" number, so the output is always the same.
const half = () => 0.5;

retry(flaky, 4, 10, 20, half)
  .then(result => console.log(result, "after", calls, "calls"))
  .then(() => retry(slow, 2, 10, 20, half))
  .catch(e => console.log("slow:", e.message))
  .then(() => retry(wrong, 4, 10, 20, half))
  .catch(e => console.log("wrong:", e.message, "no retry"));`, out: `paid after 3 calls
slow: HTTP 504
wrong: HTTP 400 no retry` },
  how: [
    ['Call once', 'Works until the network hiccups. Then the user sees an error that one retry would have fixed.'],
    ['Retry at once, many times', 'Now every client hammers a service that is already struggling.'],
    ['Wait longer each time', 'Double the wait after each failure, up to a cap.'],
    ['Add jitter', 'A random wait between 0 and that limit, so clients that failed together do not retry together.'],
    ['Pick what to retry', 'Timeouts and 503 yes. 400, 404 and business errors no.'],
    ['Put a timeout on every try', 'And keep the whole thing under the caller\'s own deadline.'],
  ],
  oops: [
    ['Retrying a payment without an idempotency key', 'It may charge twice. Send the same key on every try.'],
    ['No timeout', 'A hanging call waits for ever and holds a connection.'],
    ['Retrying in the client, the library and the proxy', 'Three layers of three tries make 27 calls. Retry in one place.'],
  ],
  words: [
    ['Exponential backoff', 'Each wait is twice the last one, up to a cap.'],
    ['Full jitter', 'Wait a random time between 0 and the backoff limit.'],
    ['Retryable error', 'One that may pass by itself, like a timeout or 503.'],
    ['Deadline', 'The time by which the whole request must be done, tries included.'],
  ],
  quiz: [
    ['Which of these should be retried?', ['503 Service Unavailable', '400 Bad Request', '404 Not Found'], 'Only temporary errors can pass by themselves.'],
    ['Why is random passed into retry()?', ['So the test always prints the same', 'Math.random is slow', 'To make it safer'], 'Fixed numbers make exact tests.'],
    ['What makes retrying a payment safe?', ['The same idempotency key on every try', 'A longer timeout', 'Fewer tries'], 'The provider refuses the second charge with that key.'],
  ],
  remember: ['A timeout on every try.', 'Retry temporary errors only, with backoff and jitter.', 'A limit, and one layer that retries.'],
  questions: [
    ['How do you stop the timed-out call from still running?', 'Pass an AbortSignal and abort it when the timer wins. fetch and most clients stop their request then.'],
    ['What is a retry budget?', 'A cap on retries as a share of all calls, for example 10%. When it is used up, fail fast, so retries cannot overload a struggling service.'],
    ['How does this fit with a circuit breaker?', 'The breaker wraps retry. After many failures it opens and fails at once, without any tries, until a test call works.'],
    ['What about Retry-After headers?', 'If the server sends one with a 429 or 503, wait at least that long instead of your own backoff.'],
  ],
  more: ['retries', 'circuit-breaker', 'idempotency'],
});
