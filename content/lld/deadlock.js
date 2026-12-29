lesson({
  id: 'deadlock', title: 'Deadlock', line: 'Each waits for the other, for ever',
  idea: 'It needs a circle of waiting. Take locks always in the same order, and no circle can form.',
  stage: sketch({
    label: 'Two threads that each hold a lock and want the other one',
    map: ['t1 a', 't2 b'],
    boxes: { t1: ['service:Thread 1', 'Sends money from A to B.'], t2: ['service:Thread 2', 'Sends money from B to A, at the same time.'], a: ['state:Lock A', 'Protects account A.'], b: ['state:Lock B', 'Protects account B.'] },
    wires: 't1-a t2-b ?t1-b ?t2-a',
    flows: [
      { name: 'Stuck', steps: [
        ['Thread 1 takes A', 'It wants to send money from A to B.', 't1>a=lock', 'a wait held by 1; t1 ok has A'],
        ['Thread 2 takes B', 'At the same moment, the other way round.', 't2>b=lock', 'b wait held by 2; t2 ok has B'],
        ['Thread 1 wants B', 'Not free, so it waits.', '!t1>b=lock?', 't1 wait waits for B'],
        ['Thread 2 wants A', 'Not free, so it waits. The circle is closed.', '!t2>a=lock?', 't2 bad waits for A; t1 bad waits for B'],
        ['Nothing moves', 'No error and no crash. The program just stands still.', '', 'a bad stuck; b bad stuck'],
      ] },
      { name: 'Same order', steps: [
        ['New rule: A before B', 'Always, whoever sends money to whom.', 't1>a=lock', 'a wait held by 1; t1 ok has A'],
        ['Thread 2 also starts with A', 'It has to wait, but it holds nothing.', '!t2>a=lock?', 't2 wait waits for A'],
        ['Thread 1 can get B', 'Nobody has it. It finishes and gives both back.', 't1>b=lock', 'b wait held by 1; t1 ok has both'],
        ['Now it is the turn of thread 2', 'A little waiting, but no standstill.', 't2>a=lock | t2>b=lock', 'a ok held by 2; b ok held by 2; t2 ok has both; t1 ok done'],
      ] },
      { name: 'With a time limit', steps: [
        ['Both are stuck', 'As in the first story.', 't1>a=lock | t2>b=lock', 'a wait held by 1; b wait held by 2'],
        ['Thread 1 gives up', 'After 50 ms it gives A back and waits a random moment.', '!t1>b=lock?', 't1 wait gave A back; a ok free'],
        ['Thread 2 goes on', 'Then thread 1 tries again from the start.', '~t2>a=lock', 'a wait held by 2; t2 ok has both'],
      ] },
    ],
  }),
  points: [
    ['Four things are needed', 'Only one may hold it. Hold one and wait for another. Nobody can take it away. A circle of waiting. Break one of them and it cannot happen.'],
    ['Order is the best cure', 'Sort by id and lock the smaller one first.'],
    ['Databases notice it', 'They find the circle, stop one transaction, and you try again.'],
    ['Related troubles', 'Livelock: all are busy stepping aside. Starvation: one never gets a turn.'],
  ],
  use: ['Whenever code takes two locks', 'Transfers between two accounts', 'Transactions that change several rows'],
  avoid: ['Calling unknown code while you hold a lock', 'Waiting without a time limit'],
  say: 'A transfer needs both accounts. I always lock the one with the smaller id first, so no circle can form. In SQL I do the same with SELECT ... FOR UPDATE ordered by id. If the database still reports a deadlock, I repeat the whole transaction a few times.',
  code: { title: 'Transfers that never get stuck', text: `// One at a time. The others wait in a row.
class Lock {
  private locked: boolean;
  private waiting: (() => void)[];

  constructor() {
    this.locked = false;
    this.waiting = [];
  }

  // Take the lock, or wait for your turn.
  async acquire() {
    if (!this.locked) {
      this.locked = true;
      return;
    }
    await new Promise<void>(resolve => this.waiting.push(resolve));
  }

  // Hand the lock to the next one. If nobody waits, it is free.
  release() {
    const next = this.waiting.shift();
    if (next) {
      next();
    } else {
      this.locked = false;
    }
  }
}

// Each account has its own lock.
class Account {
  id: number;
  cents: number;
  lock: Lock;

  constructor(id: number, cents: number) {
    this.id = id;
    this.cents = cents;
    this.lock = new Lock();
  }
}

// Two transfers can never wait for each other, because both lock in the same order.
const transfer = async (from: Account, to: Account, cents: number) => {
  // The whole trick: the smaller id always comes first
  const [first, second] = from.id < to.id ? [from, to] : [to, from];

  await first.lock.acquire();
  await second.lock.acquire();

  try {
    if (from.cents < cents) throw new Error("not enough money");
    from.cents -= cents;
    to.cents += cents;
  } finally {
    second.lock.release();
    first.lock.release();
  }
};

// Three transfers at the same time, in both directions.
const demo = async () => {
  const asha = new Account(1, 1000);
  const ben = new Account(2, 1000);

  await Promise.all([
    transfer(asha, ben, 300),
    transfer(ben, asha, 100),
    transfer(asha, ben, 50),
  ]);
  console.log(asha.cents, ben.cents, asha.cents + ben.cents);
};

demo();`, out: '750 1250 2000' },
  story: [
    ['🌉', 'The narrow bridge', 'Two cars meet in the middle of a narrow bridge. Neither wants to drive back.'],
    ['🍴', 'One knife, one fork', 'Asha has the knife and waits for the fork. Ben has the fork and waits for the knife. Both stay hungry.'],
    ['1️⃣', 'A rule', '"Take the knife first." Now one of them has both and eats. Then the other eats.'],
  ],
  link: 'Knife and fork are two locks, and "knife first" is a fixed lock order.',
  why: 'One lock is easy. As soon as code needs two, there is a chance that two threads take them in opposite order. It works a thousand times and then stands still on a busy evening, without any error message. Since tests rarely find it, you must prevent it by design.',
  how: [
    ['Find places with two locks', 'Also hidden ones: a method with a lock that calls another method with a lock.'],
    ['Agree on an order', 'By id, by name, whatever, as long as it is the same everywhere.'],
    ['Take all before you start', 'And give all back in finally.'],
    ['Set a time limit', 'tryLock(50 ms). If it fails, give back everything, wait a random moment and start again.'],
    ['Better: need only one lock', 'One lock for both accounts, or one worker that does all transfers one after the other.'],
    ['Find it when it happens', 'A thread dump shows who holds what and who waits for whom.'],
  ],
  example: ['Why it shows up only on busy days', ['The bad moment is 0.1 ms long: between the first and the second lock.', '10 transfers a second between the same two accounts: nearly never both in that moment.', '1,000 a second: about 100 fall into such a moment of another one, each second.', 'So the bug sleeps for months and wakes up on the day of the sale.']],
  real: [
    ['PostgreSQL, MySQL', 'Report "deadlock detected" and undo one of the two.'],
    ['Java', 'jstack prints "Found one Java-level deadlock" with both threads.'],
    ['Services', 'A calls B, and B calls A back. With all workers waiting, that is a deadlock over the network.'],
  ],
  words: [
    ['Deadlock', 'A circle of waiting that never ends.'],
    ['Livelock', 'All keep moving but nobody gets on, like two people in a corridor stepping to the same side.'],
    ['Starvation', 'One waits for ever because others are always faster.'],
    ['Lock ordering', 'The rule in which order locks are taken.'],
  ],
  oops: [
    ['"I will just make the time limit longer"', 'Then all stand still for longer. Fix the order.'],
    ['Retrying at once after a deadlock', 'Both do it again at the same moment. Wait a random time.'],
  ],
  quiz: [
    ['What makes a circle of waiting impossible?', ['All take locks in the same order', 'More threads', 'Faster processors'], 'Whoever has the first lock will never wait for someone who still needs it.'],
    ['The database reports a deadlock. What should your code do?', ['Repeat the whole transaction', 'Ignore it', 'Restart the database'], 'One was undone completely, so it is safe to run it again.'],
    ['Transfer from account 9 to account 4. Which one is locked first?', ['4', '9', 'Both at once'], 'The smaller id first, whatever the direction of the money.'],
  ],
  remember: ['Two locks and two orders make a deadlock.', 'Smallest id first, always.', 'Time limit plus random wait as a safety net.'],
  questions: [
    ['Can a deadlock happen with a single lock?', 'Yes, if a thread takes it twice and the lock does not allow that. A reentrant lock counts how often the same thread has it.'],
    ['Can JavaScript have deadlocks?', 'Not with threads, but with promises: two async functions that each wait for a lock the other holds. The code above would be stuck without the fixed order.'],
    ['How do databases find deadlocks?', 'They keep a picture of who waits for whom and look for circles in it. When there is one, the transaction that is cheapest to undo is stopped.'],
  ],
  more: ['mutex', 'transactions', 'distributed-locks', 'producer-consumer'],
});
