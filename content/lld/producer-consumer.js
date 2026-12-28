lesson({
  id: 'producer-consumer', title: 'Producer and consumer', line: 'A small buffer between fast and slow',
  idea: 'One side makes work, the other does it. A buffer with a limit keeps the fast side from drowning the slow one.',
  stage: sketch({
    label: 'A producer and two consumers around a buffer of four places',
    map: ['. . c1', 'prod buffer .', '. . c2'],
    tall: ['. prod .', '. buffer .', 'c1 . c2'],
    boxes: { prod: ['service:Reader', 'Reads lines from a file very quickly.'], buffer: ['cells:Buffer = _ _ _ _', 'Four places. Full means the producer waits. Empty means the consumers wait.'], c1: 'service:Worker 1', c2: 'service:Worker 2' },
    wires: 'prod-buffer buffer-c1 buffer-c2',
    flows: [
      { name: 'Smooth', steps: [
        ['Put work in', 'Three items, one free place.', 'prod>buffer=1, 2, 3', 'buffer = 1 2 3 _'],
        ['Workers take it out', 'Each item goes to one worker only.', 'buffer>c1=1 | buffer>c2=2', 'buffer = 3 _ _ _; c1 wait on 1; c2 wait on 2'],
        ['Both sides keep going', 'Neither waits for the other.', 'prod>buffer=4, 5', 'buffer = 3 4 5 _; c1 ok; c2 ok'],
      ] },
      { name: 'Full', steps: [
        ['The producer is faster', 'All places are taken.', 'prod>buffer=6', 'buffer = 3 4 5 6; c1 wait busy; c2 wait busy'],
        ['Now it must wait', 'This is back pressure. Without a limit, the buffer would grow until memory is gone.', '!prod>buffer=7?', 'prod bad waiting'],
        ['A place gets free', 'The producer is woken up and continues.', 'buffer>c1=3 | prod>buffer=7', 'buffer = 4 5 6 *7; prod ok'],
      ] },
      { name: 'Empty', steps: [
        ['Nothing to do', 'Workers sleep. They do not ask again and again in a loop, which would burn the processor.', '', 'buffer = _ _ _ _; c1 - sleeping; c2 - sleeping'],
        ['New work wakes one', 'One item, one worker.', 'prod>buffer>c1=8', 'c1 ok awake'],
        ['Time to stop', 'Send one "stop" item per worker, so each finishes and leaves.', 'prod>buffer>c1=stop | prod>buffer>c2=stop', 'c1 - finished; c2 - finished'],
      ] },
    ],
  }),
  points: [
    ['Bounded buffer', 'The limit is the most important part. It turns "out of memory" into "please wait".'],
    ['Wait and wake', 'Condition variables, semaphores or a blocking queue. Most languages have the queue ready-made.'],
    ['Thread pool', 'A fixed number of workers and one queue of jobs. The same pattern.'],
    ['Between machines', 'Replace the buffer with Kafka or SQS and it is a system design answer.'],
  ],
  use: ['Reading and processing at different speeds', 'Limiting how many things run at once', 'Uploads, image work, log writing'],
  avoid: ['A buffer with no limit', 'Checking in a tight loop', 'Forgetting how to shut down without losing items'],
  say: 'I put a bounded queue between them. When it is full the producer waits, which protects memory. The number of consumers is a setting, and on shutdown I stop the producer first, let the queue empty, then stop the workers.',
  code: { title: 'A bounded queue with async and await', text: `class BoundedQueue<T> {
  private items: T[] = [];
  private getters: ((v: T) => void)[] = [];
  private putters: (() => void)[] = [];
  constructor(private size: number) {}

  async put(item: T) {
    while (this.items.length >= this.size) await new Promise<void>(r => this.putters.push(r)); // full: wait
    const waiting = this.getters.shift();
    waiting ? waiting(item) : this.items.push(item);
  }
  async take(): Promise<T> {
    if (!this.items.length) return new Promise<T>(r => this.getters.push(r));                  // empty: wait
    const item = this.items.shift()!;
    this.putters.shift()?.();                                                                  // a place is free
    return item;
  }
}

const queue = new BoundedQueue<string>(2);
async function producer() {
  for (const x of ['a', 'b', 'c', 'd']) { await queue.put(x); console.log('put', x); }
  await queue.put('stop');
}
async function consumer() {
  for (let x = await queue.take(); x !== 'stop'; x = await queue.take()) {
    await new Promise<void>(r => setTimeout(r, 5)); // slow work
    console.log('  done', x);
  }
}
producer(); consumer();`, out: `put a
put b
put c
  done a
put d
  done b
  done c
  done d` },
  questions: [
    ['Why "while" and not "if" around the wait?', 'After waking up, someone else may already have taken the free place. Always check again.'],
    ['How many workers?', 'For heavy calculation, about the number of cores. For work that mostly waits on the network, many more. Measure.'],
    ['What if a worker crashes with an item?', 'In memory it is lost. If that matters, use a durable queue that needs a confirmation.'],
  ],
  more: ['mutex', 'queues', 'message-broker'],
});
