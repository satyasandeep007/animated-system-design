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

// Give the others a chance to run.
const pause = () => new Promise<void>(resolve => setTimeout(resolve, 1));

// Read, wait, write. In between, someone else can change the balance.
const withdraw = async (amount: number) => {
  const current = balance;    // read
  await pause();              // others run here
  balance = current - amount; // write an old answer
};

// Lets one job run at a time.
class Mutex {
  private last: Promise<unknown>;

  constructor() {
    this.last = Promise.resolve(); // nobody is waiting yet
  }

  // Start when the job before is finished.
  runExclusive(job: () => Promise<void>) {
    const result = this.last.then(job);
    this.last = result.catch(() => {}); // also go on after an error
    return result;
  }
}

// The same two withdrawals, first without and then with the mutex.
const demo = async () => {
  await Promise.all([withdraw(30), withdraw(50)]);
  console.log("unsafe:", balance, "(should be 20)");

  balance = 100;
  const mutex = new Mutex();
  await Promise.all([
    mutex.runExclusive(() => withdraw(30)),
    mutex.runExclusive(() => withdraw(50)),
  ]);
  console.log("with a mutex:", balance);
};

demo();`, out: `unsafe: 50 (should be 20)
with a mutex: 20` },
  story: [
    ['🍪', 'The last cookie', 'Two children look into the jar at the same time. Both see one cookie. Both reach in.'],
    ['💥', 'Trouble', 'Each was sure there was one left, and each was right when they looked.'],
    ['🔑', 'One key for the jar', 'Whoever has the key may look and take. The other waits. Now "look and take" is one step.'],
  ],
  link: 'The jar is shared data, the clash is a race condition, and the key is a mutex.',
  why: 'Threads run at the same time and can be stopped between any two steps. Even count = count + 1 is three steps: read, add, write. If another thread comes in between, one change is lost. It happens rarely, so tests miss it and customers find it.',
  how: [
    ['Find the shared data', 'What do several threads read and change? A counter, a map, a balance.'],
    ['Find the steps that belong together', 'Check and change must not be split. That is the critical section.'],
    ['Lock, work, unlock', 'Take the lock before and give it back after, also when there is an error (finally).'],
    ['Hold it briefly', 'No network calls and no disk while you hold it. Everyone else is waiting.'],
    ['Several locks? Always the same order', 'If all take A before B, nobody can wait in a circle.'],
  ],
  example: ['Two threads add one', ['count is 5. Thread 1 reads 5. Thread 2 reads 5.', 'Thread 1 writes 6. Thread 2 writes 6.', 'Two additions, but the count went up by one.', 'With a lock: thread 2 waits, reads 6 and writes 7.', '1 million additions without a lock can easily lose thousands.']],
  real: [
    ['Java', 'synchronized, ReentrantLock, AtomicInteger.'],
    ['Go', 'sync.Mutex, and a race detector that you switch on in tests.'],
    ['JavaScript', 'Has one thread, but after each await others may have run. So check and change can still be split.'],
  ],
  words: [
    ['Race condition', 'The result depends on who is faster.'],
    ['Critical section', 'The steps that only one may do at a time.'],
    ['Deadlock', 'Each waits for the lock the other one holds.'],
    ['Atomic', 'Happens as one step that cannot be split.'],
  ],
  oops: [
    ['Locking only the write', 'The read before it must be inside as well, or you decide with old data.'],
    ['One lock for the whole program', 'Correct but slow. Use one lock per account or per item when many threads wait.'],
  ],
  quiz: [
    ['if (stock > 0) stock = stock - 1. What must be inside the lock?', ['The check and the change', 'Only the change', 'Only the check'], 'Between the two another thread could take the last item.'],
    ['Thread 1 holds A and wants B. Thread 2 holds B and wants A. What is it?', ['A deadlock', 'A race condition', 'Normal waiting'], 'Neither can go on. Take locks always in the same order.'],
    ['Your app runs on three servers. Does a mutex protect the stock?', ['No, it works inside one process only', 'Yes', 'Only at night'], 'Use the database: UPDATE ... SET stock = stock - 1 WHERE stock > 0.'],
  ],
  remember: ['Check and change belong together.', 'Hold a lock briefly and always give it back.', 'It works in one process only.'],
  questions: [
    ['JavaScript has one thread. Why does it need this?', 'One thread runs one piece at a time, but every await is a door where another request can come in. Checks before an await may be false after it.'],
    ['What four things make a deadlock?', 'Only one can hold it, you hold one while waiting for another, nobody can take it from you, and the waiting forms a circle. Break any one of them, usually with a fixed order.'],
    ['What is starvation?', 'Someone never gets a turn because others always go first. A fair lock serves them in order.'],
  ],
  more: ['producer-consumer', 'transactions', 'distributed-locks'],
});
