lesson({
  id: 'promise-pool', title: 'Promise pool', line: 'Run a thousand async calls, but never more than five at a time',
  idea: 'Start a fixed number of workers. Each one takes the next task when it finishes the last, so at most that many run at once, and the results keep the order of the tasks.',
  stage: sketch({
    label: 'Five tasks run through a pool of two workers',
    map: ['code pool todo', '. running done'],
    boxes: { code: 'client:Your code', pool: ['service:runPool', 'Limit 2.'], todo: ['cells:Waiting =', 'Tasks not started yet.'], running: ['cells:Running =', 'Never more than the limit.'], done: ['cells:Done =', 'Results, in the order of the tasks.'] },
    wires: 'code-pool pool-todo pool-running running-done',
    flows: [{ name: 'Use it', steps: [
      ['Five tasks, limit 2', 'Two workers start.', 'code>pool>todo=5 tasks', 'todo = 3 4 5; running = 1 2'],
      ['Task 2 finishes first', 'Its worker takes task 3 at once.', 'running>done=2', 'done = _ 2; running = 1 3; todo = 4 5'],
      ['Tasks 1 and 3 finish', 'Both workers take the next ones.', 'running>done=1, 3', 'done = 1 2 3; running = 4 5; todo = '],
      ['All done', 'Results in task order, not in finish order.', 'pool>code=1 2 3 4 5', 'done = 1 2 3 4 5; running = '],
    ] }],
  }),
  needs: ['Run many async tasks with at most N at the same time', 'Return the results in the order of the tasks', 'Start the next task as soon as one finishes', 'Decide what happens when a task fails'],
  ask: ['Should one failure stop everything, or collect all results?', 'Is there a time limit per task?', 'Do tasks arrive all at once or over time?', 'Should we retry failed tasks?'],
  classes: [
    ['runPool', 'function', ['tasks: (() => Promise<T>)[]', 'limit: number'], ['returns Promise<T[]>'], 'Tasks are functions, so nothing starts before the pool decides.'],
    ['worker', 'inner function', ['next: shared index'], ['loop: take, await, store'], 'JavaScript runs one piece at a time, so next++ needs no lock.'],
  ],
  why: [
    ['Tasks as functions', 'A promise starts the moment it is made. Passing functions lets the pool decide when.'],
    ['N workers, not N batches', 'Batches wait for the slowest one. Workers start the next task as soon as they are free.'],
    ['Results by index', 'Finish order is random. Writing to results[i] keeps the task order.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I restate it: many async tasks, at most a few at a time, results in order. I ask whether one failure should stop everything.'],
      ['Plan with an example', 'Five tasks, limit 2. I draw who runs when. The key point: a free worker starts the next task at once, it does not wait for a batch.'],
      ['The shape', 'Tasks come as functions, so they do not start too early. A results array of the same length, and an index of the next task to start.'],
      ['One worker', 'A loop: take the next index, run that task, store the result at its index. JavaScript runs one piece at a time, so next++ is safe.'],
      ['Start the workers', 'Start as many workers as the limit, but not more than there are tasks, and wait for all of them.'],
      ['Try it', 'Fake tasks that wait a few milliseconds and count how many run at once. I expect the results in order and at most 2 at once.'],
    ],
    text: `//@ 1
// Problem: run many async tasks, but at most "limit" at the same time
// Results come back in the order of the tasks, not in the order they finish.

//@ 2
// tasks 1..5, limit 2
// start 1 and 2
// 2 ends --> start 3
// 1 ends --> start 4, and so on
// result: [1, 2, 3, 4, 5]

// Runs the tasks with at most "limit" running at once.
//@ 1 js
async function runPool(tasks, limit) {
//@ 1 ts
async function runPool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
//@ 3
  const results: T[] = new Array(tasks.length);
  let next = 0; // the next task to start
//@ 4

  // One worker: take the next task, run it, store the result, repeat.
  async function worker() {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  }
//@ 5

  const count = Math.min(limit, tasks.length);
  await Promise.all(Array.from({ length: count }, () => worker()));
  return results;
//@ 1
}
//@ 6

// Waits a number of milliseconds.
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

let running = 0;
let most = 0;

// A fake task that takes some time and counts how many run at once.
const task = (id: number, ms: number) => async () => {
  running++;
  most = Math.max(most, running);
  await sleep(ms);
  running--;
  return id;
};

const tasks = [task(1, 30), task(2, 10), task(3, 20), task(4, 10), task(5, 10)];

runPool(tasks, 2).then(results => {
  console.log(results.join(" "));
  console.log("at most", most, "at once");
});`, out: `1 2 3 4 5
at most 2 at once` },
  how: [
    ['Promise.all on everything', 'All thousand calls start at once. The other service, or your own memory, gives up.'],
    ['Batches of five', 'Better, but each batch waits for its slowest task while the others sit idle.'],
    ['Workers that pull', 'Start five workers. Each takes the next task when it is free, so five are always busy.'],
    ['Keep the order', 'Store each result at its task index.'],
    ['Decide on failure', 'Promise.all stops at the first error. If you want all results, store { ok, value } or { ok, error } per task.'],
  ],
  oops: [
    ['Passing promises instead of functions', 'They all start when you make the array, before the pool can limit them.'],
    ['Pushing results as they finish', 'The order is then the finish order. Write to results[i].'],
    ['Batching with Promise.all per batch', 'Slow tasks hold the whole batch. Pull-based workers keep all slots busy.'],
  ],
  words: [
    ['Concurrency limit', 'The most tasks allowed to run at the same time.'],
    ['Worker', 'A loop that keeps taking the next task until none are left.'],
    ['Backpressure', 'Slowing the producer down so the consumer is not flooded.'],
    ['Promise.allSettled', 'Waits for all promises and reports each as fulfilled or rejected.'],
  ],
  quiz: [
    ['Why pass tasks as functions?', ['A promise starts as soon as it is made', 'Functions are faster', 'Promises cannot be stored'], 'The pool must decide when each one starts.'],
    ['Why are workers better than batches?', ['A free worker starts the next task at once', 'They use less memory', 'They keep the order'], 'Batches wait for their slowest task.'],
    ['Do two workers need a lock around next++?', ['No, JavaScript runs one piece of code at a time', 'Yes, always', 'Only in TypeScript'], 'Workers only switch at await.'],
  ],
  remember: ['Tasks as functions, started by the pool.', 'N workers pull the next task.', 'Results by index keep the order.'],
  questions: [
    ['How do you keep going when one task fails?', 'Catch inside the worker and store { ok: false, error } at that index, like Promise.allSettled. Return all results at the end.'],
    ['How would you add a timeout per task?', 'Race each task against a timer with Promise.race, and give an AbortSignal to the task so it can stop its own work.'],
    ['Tasks keep arriving over time. What changes?', 'Use a queue that workers wait on. add() pushes a task and returns a promise for its result, and the pool size stays fixed.'],
    ['Where would you use this in a backend?', 'Calling a partner API with a rate limit, sending a batch of webhooks, or reading many files without opening thousands of sockets.'],
  ],
  more: ['producer-consumer', 'task-scheduler', 'rate-limiter'],
});
