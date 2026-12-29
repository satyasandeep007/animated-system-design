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
  code: { title: 'A bounded queue with async and await', text: `// A queue with a limit, so a fast producer has to wait.
//@ ts
class BoundedQueue<T> {
//@ js
class BoundedQueue {
//@ all
  private size: number;
  private items: T[];
  private waitingProducers: (() => void)[];
  private waitingConsumers: (() => void)[];

  constructor(size: number) {
    this.size = size;
    this.items = [];
    this.waitingProducers = [];
    this.waitingConsumers = [];
  }

  // Add an item. Wait while the queue is full.
  async put(item: T) {
    while (this.items.length === this.size) {
      await new Promise<void>(resolve => this.waitingProducers.push(resolve));
    }

    this.items.push(item);
    this.wakeUp(this.waitingConsumers); // there is something to take
  }

  // Take the oldest item. Wait while the queue is empty.
  async take() {
    while (this.items.length === 0) {
      await new Promise<void>(resolve => this.waitingConsumers.push(resolve));
    }

    const item = this.items.shift()!;
    this.wakeUp(this.waitingProducers); // there is room again
    return item;
  }

  // Let the first one in the row go on, if somebody waits.
  private wakeUp(waiting: (() => void)[]) {
    const next = waiting.shift();
    if (next) next();
  }
}

const queue = new BoundedQueue<string>(2);

// Makes letters as fast as it can.
const producer = async () => {
  for (const letter of ["a", "b", "c", "d"]) {
    await queue.put(letter);
    console.log("put", letter);
  }
  await queue.put("stop");
};

// Slow on purpose, so the queue fills up.
const consumer = async () => {
  let letter = await queue.take();

  while (letter !== "stop") {
    await new Promise<void>(resolve => setTimeout(resolve, 5)); // slow work
    console.log("  done", letter);
    letter = await queue.take();
  }
};

producer();
consumer();`, out: `put a
put b
put c
  done a
put d
  done b
  done c
  done d` },
  story: [
    ['🍞', 'A bakery', 'The baker puts bread on a shelf. The seller takes bread from the shelf.'],
    ['📚', 'The shelf has 10 places', 'If it is full, the baker takes a break. If it is empty, the seller waits.'],
    ['🤝', 'They need not meet', 'One can be quick for a while and the other slow. The shelf evens it out.'],
  ],
  link: 'The baker is a producer, the seller a consumer, and the shelf is a buffer with a limit.',
  why: 'One part makes work and another does it, and their speeds differ. If they are tied together, the faster one always waits. A buffer lets both run freely. The limit matters just as much: without it a fast producer fills the memory until the program dies.',
  how: [
    ['A queue with a limit', 'For example 100 places, guarded by a lock.'],
    ['put(): full? Wait', 'The producer sleeps until there is room, adds the item and wakes a consumer.'],
    ['take(): empty? Wait', 'The consumer sleeps until there is something, takes it and wakes a producer.'],
    ['Check again after waking up', 'Use while and not if. Someone else may have been faster.'],
    ['Finish cleanly', 'At the end send a special "done" item for each consumer, so they do not wait for ever.'],
  ],
  example: ['How many consumers?', ['Producer: 200 pictures a second. One consumer needs 20 ms, so 50 a second.', '200 / 50 = 4 consumers just to keep up. Take 5.', 'A rush of 400 a second for 2 seconds: 800 come in, 500 are done, 300 wait.', 'With 100 places the shelf is soon full and the producer has to slow down.', 'That is on purpose: memory stays small. Want no slowing down? Then the buffer needs 300 places.']],
  real: [
    ['Thread pools', 'Tasks wait in a queue and a fixed number of threads take them.'],
    ['Go channels', 'make(chan Job, 100) is exactly this.'],
    ['Kafka and SQS', 'The same idea between machines.'],
  ],
  words: [
    ['Bounded buffer', 'A queue with a maximum size.'],
    ['Backpressure', 'The producer is slowed down because the consumer cannot keep up.'],
    ['Condition variable', 'A way to sleep until someone says "something changed".'],
  ],
  oops: [
    ['A queue without a limit', 'It hides the problem until the memory is full. Always set a limit and say what happens then.'],
    ['Checking in a loop without sleeping', 'It burns a whole processor core for nothing. Wait until you are woken up.'],
  ],
  quiz: [
    ['The buffer is full. What should the producer do?', ['Wait, or refuse the new work', 'Make the buffer bigger for ever', 'Delete the oldest without telling'], 'Both keep memory under control. Which one is right depends on the product.'],
    ['Why "while (empty) wait()" and not "if"?', ['Someone else may have taken the item first', 'while is faster', 'if is not allowed there'], 'After waking up you must look again.'],
    ['Consumers are always slower than the producer. Does a larger buffer help?', ['No, it only fills up later', 'Yes, it solves it', 'Yes, if it is very large'], 'You need more or faster consumers.'],
  ],
  remember: ['A buffer between two speeds.', 'It always needs a limit.', 'Full: wait. Empty: wait. Then check again.'],
  questions: [
    ['Why "while" and not "if" around the wait?', 'After waking up, someone else may already have taken the free place. Always check again.'],
    ['How many workers?', 'For heavy calculation, about the number of cores. For work that mostly waits on the network, many more. Measure.'],
    ['What if a worker crashes with an item?', 'In memory it is lost. If that matters, use a durable queue that needs a confirmation.'],
  ],
  more: ['mutex', 'queues', 'message-broker'],
});
