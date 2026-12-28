lesson({
  id: 'mutex', title: 'Race conditions and mutexes', line: 'Two at once, and one change disappears',
  idea: 'Read, change, write is three steps. If someone else gets in between, one change is lost. A mutex lets only one in at a time.',
  stage: sketch({
    label: 'Two threads adding to a counter',
    map: ['t1 . .', '. lock counter', 't2 . .'],
    tall: ['t1 . t2', '. lock .', '. counter .'],
    boxes: { t1: 'service:Thread 1', t2: 'service:Thread 2', lock: ['state:Mutex', 'A key. Whoever holds it may go in. The others wait.'], counter: ['store:counter', 'A number in shared memory.'] },
    wires: '?t1-counter ?t2-counter t1-lock t2-lock lock-counter',
    flows: [
      { name: 'The race', steps: [
        ['Both read 5', 'In the same moment.', 'counter>t1=5 | counter>t2=5', 'counter - 5; t1 wait has 5; t2 wait has 5'],
        ['Thread 1 writes 6', '5 + 1.', 't1>counter=6', 'counter ok 6; t1 ok'],
        ['Thread 2 writes 6', 'Also 5 + 1. It never saw the first change.', '!t2>counter=6', 'counter bad 6, not 7; t2 ok'],
      ] },
      { name: 'With a mutex', steps: [
        ['Thread 1 takes the key', 'Thread 2 has to wait outside.', 't1>lock=lock | ~t2>lock=lock?', 'lock ok held by 1; t2 wait waiting; counter - 5'],
        ['Read, add, write', 'Nobody can get in between.', 't1>lock>counter=6', 'counter ok 6'],
        ['Give the key back', 'Always, even after an error. That is what finally is for.', 't1>lock=unlock', 'lock wait next; t1 -'],
        ['Thread 2 goes in', 'It reads 6 and writes 7.', 't2>lock>counter=7', 'counter ok 7; t2 ok; lock ok held by 2'],
      ] },
    ],
  }),
  points: [
    ['Critical section', 'The few lines that must not be interrupted. Keep it short.'],
    ['Mutex and semaphore', 'A mutex lets one in. A semaphore lets N in, such as ten downloads at a time.'],
    ['Read/write lock', 'Many readers together, or one writer alone.'],
    ['Atomic operations', 'The processor can add in one step. For a plain counter this is simpler and faster than a lock.'],
  ],
  use: ['Shared memory with more than one thread', 'In JavaScript too: another request can run at every await', 'Limits, such as at most five calls at once'],
  avoid: ['Slow work or network calls while holding a lock', 'Two locks taken in different orders. That is how deadlocks start', 'Sharing at all, if a message or a copy would do'],
  say: 'The check and the update must be one step. Inside one process I use a mutex around just those lines. Across servers a mutex does not help, so I do it in the database with a row lock or a conditional update.',
  code: { title: 'The same race in async code', text: `let balance = 100;
const pause = () => new Promise<void>(r => setTimeout(r, 1));

async function unsafe(amount: number) {
  const now = balance;      // read
  await pause();            // others run here
  balance = now - amount;   // write an old answer
}

class Mutex {
  private last: Promise<void> = Promise.resolve();
  run<T>(work: () => Promise<T>): Promise<T> {
    const result = this.last.then(work);
    this.last = result.then(() => {}, () => {}); // also go on after an error
    return result;
  }
}

async function demo() {
  await Promise.all([unsafe(30), unsafe(50)]);
  console.log('unsafe:', balance, '(should be 20)');
  balance = 100;
  const m = new Mutex();
  await Promise.all([m.run(() => unsafe(30)), m.run(() => unsafe(50))]);
  console.log('with a mutex:', balance);
}
demo();`, out: `unsafe: 50 (should be 20)
with a mutex: 20` },
  questions: [
    ['JavaScript has one thread. Why does it need this?', 'One thread runs one piece at a time, but every await is a door where another request can come in. Checks before an await may be false after it.'],
    ['What four things make a deadlock?', 'Only one can hold it, you hold one while waiting for another, nobody can take it from you, and the waiting forms a circle. Break any one of them, usually with a fixed order.'],
    ['What is starvation?', 'Someone never gets a turn because others always go first. A fair lock serves them in order.'],
  ],
  more: ['producer-consumer', 'transactions', 'distributed-locks'],
});
