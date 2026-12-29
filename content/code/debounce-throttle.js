lesson({
  id: 'debounce-throttle', title: 'Debounce and throttle', line: 'Calls come in a burst. Run once at the end, or at most once per window',
  idea: 'Debounce waits until the calls stop, then runs once with the last arguments. Throttle runs at most once per time window, no matter how many calls come.',
  stage: sketch({
    label: 'A burst of calls through debounce and throttle, with a 20 ms window',
    map: ['code debounce dout', '. throttle tout'],
    boxes: { code: 'client:Calls', debounce: ['service:debounce', 'Waits for 20 ms of quiet.'], throttle: ['service:throttle', 'At most once per 20 ms.'], dout: ['cells:Ran =', 'What debounce let through.'], tout: ['cells:Ran =', 'What throttle let through.'] },
    wires: 'code-debounce code-throttle debounce-dout throttle-tout',
    flows: [{ name: 'Use it', steps: [
      ['Calls at 0, 5 and 10 ms', 'A burst, like key presses.', 'code>debounce=h, he, hel | code>throttle=1, 2, 3', 'tout = 1'],
      ['Throttle ran the first one', '2 and 3 came inside the window and were dropped.', '', 'tout = 1'],
      ['Quiet from 10 to 30 ms', 'Debounce runs once, with the last arguments.', 'debounce>dout=hel', 'dout = hel'],
      ['Another call at 30 ms', 'A new window has started, so throttle runs it.', 'code>throttle>tout=4', 'tout = 1 4'],
    ] }],
  }),
  needs: ['debounce(fn, ms): run fn once, ms after the last call, with the last arguments', 'throttle(fn, ms): run fn at most once per ms', 'Both keep the types of fn\'s arguments', 'Easy to test without real waiting where possible'],
  ask: ['Should throttle also run the last call at the end of the window?', 'Should debounce run on the first call too?', 'Do we need cancel or flush?', 'Is the result of fn needed?'],
  classes: [
    ['debounce', 'function', ['fn', 'ms'], ['returns a function with the same arguments'], 'Each call starts a timer. Only the timer of the newest call runs fn.'],
    ['throttle', 'function', ['fn', 'ms', 'now'], ['returns a function with the same arguments'], 'Remembers when it last ran. The clock is passed in for tests.'],
  ],
  why: [
    ['Debounce for "when they stop"', 'Search as you type, save a draft, resize. Only the final state matters.'],
    ['Throttle for "not too often"', 'Scroll position, progress updates, calls to a rate-limited API.'],
    ['A counter instead of a timer id', 'Each call gets a number. When a timer fires, it only runs if no newer call came. clearTimeout does the same with less waste.'],
    ['Clock passed into throttle', 'The test sets the time by hand.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I restate both, and say the difference in one line: debounce waits for quiet, throttle keeps a steady rate. I ask about leading and trailing calls.'],
      ['Debounce', 'Each call gets a number and starts a timer. When a timer fires, it runs fn only if its number is still the newest. Normally you would clearTimeout the old timer instead.'],
      ['Throttle', 'Remember when fn last ran. A call runs if a whole window has passed since then, otherwise it is dropped.'],
      ['Try throttle', 'With a fake clock: calls at 0, 5, 10 and 30. I expect 1 and 4.'],
      ['Try debounce', 'Calls at 0, 5 and 10 ms with real timers. I expect one call, with "hel", after the quiet time.'],
    ],
    text: `//@ 1
// Problem: debounce and throttle
// debounce: run once, ms after the calls stop, with the last arguments.
// throttle: run at most once every ms, and drop calls in between.

//@ 2
// Runs fn once the calls have stopped for ms.
//@ 2 js
function debounce(fn, ms) {
//@ 2 ts
function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
//@ 2
  let newest = 0;
  return (...args: A) => {
    const mine = ++newest;
    // Only the timer of the newest call may run fn.
    setTimeout(() => {
      if (mine === newest) fn(...args);
    }, ms);
  };
}
//@ 3

// Runs fn at most once every ms. The clock is passed in, so tests need no waiting.
//@ 3 js
function throttle(fn, ms, now) {
//@ 3 ts
function throttle<A extends unknown[]>(fn: (...args: A) => void, ms: number, now: () => number) {
//@ 3
  let last = -Infinity;
  return (...args: A) => {
    if (now() - last < ms) return; // still inside the window
    last = now();
    fn(...args);
  };
}
//@ 4

let time = 0;
const update = throttle((n: number) => console.log("throttle ran", n), 20, () => time);

time = 0;
update(1);
time = 5;
update(2);
time = 10;
update(3);
time = 30;
update(4);
//@ 5

const save = debounce((text: string) => console.log("debounce saved", text), 20);

// Waits a number of milliseconds.
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

// Three quick calls, 5 ms apart, like key presses.
(async () => {
  save("h");
  await sleep(5);
  save("he");
  await sleep(5);
  save("hel");
})();`, out: `throttle ran 1
throttle ran 4
debounce saved hel` },
  how: [
    ['Name the difference', 'Debounce: only the last call of a burst, after quiet. Throttle: a steady rate during the burst.'],
    ['Debounce with a timer', 'Each call cancels the old timer and starts a new one. When a timer finally fires, the burst is over.'],
    ['Throttle with a time stamp', 'Run if the window has passed since the last run, else drop the call.'],
    ['Leading and trailing', 'Some versions also run throttle at the end of a window with the last call, or debounce right at the start. Ask which one is wanted.'],
    ['Keep the types', 'Generic over the argument list, so the returned function takes the same arguments as fn.'],
  ],
  oops: [
    ['Debounce that keeps the first arguments', 'Users want the last search text, not the first letter.'],
    ['Throttle that never runs the last call', 'For a progress bar, the final 100% is lost. Add a trailing call if it matters.'],
    ['Creating a new debounced function on every render or request', 'Each one has its own timer, so nothing is debounced.'],
  ],
  words: [
    ['Debounce', 'Wait until calls stop for a while, then run once.'],
    ['Throttle', 'Run at most once per time window.'],
    ['Leading edge', 'Running on the first call of a burst.'],
    ['Trailing edge', 'Running after the last call of a burst or window.'],
  ],
  quiz: [
    ['Search as you type should call the server...', ['With debounce, after the user pauses', 'With throttle, on every key', 'On every key'], 'Only the final text matters.'],
    ['Throttle, 20 ms window, calls at 0, 5, 10 and 30. Which run?', ['0 and 30', 'Only 0', 'All four'], '5 and 10 fall inside the first window.'],
    ['Debounce, calls at 0, 5 and 10 ms, wait 20 ms. When does fn run?', ['Once, at about 30 ms', 'Three times', 'At 20 ms'], '20 ms after the last call.'],
  ],
  remember: ['Debounce waits for quiet, then runs once.', 'Throttle keeps a steady rate.', 'Ask about leading and trailing calls.'],
  questions: [
    ['How would you add cancel and flush to debounce?', 'Keep the timer id and the last arguments. cancel clears the timer. flush clears it and runs fn at once with the saved arguments.'],
    ['Where do these appear in backend code?', 'Debounce: batching many change events into one cache rebuild. Throttle: logging or metrics that would flood, and progress updates to clients.'],
    ['How is throttle different from a rate limiter?', 'Throttle drops or delays calls inside one process. A rate limiter counts per user across servers and answers 429.'],
  ],
  more: ['rate-limiter', 'producer-consumer', 'retry-timeout'],
});
