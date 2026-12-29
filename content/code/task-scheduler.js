lesson({
  id: 'task-scheduler', title: 'Task scheduler', line: 'Run this in 5 minutes, and that one every hour',
  idea: 'Keep tasks sorted by time. Look only at the first one, sleep until it is due, then run it.',
  stage: sketch({
    label: 'A scheduler with tasks sorted by time and two workers',
    map: ['app sched clock', '. heap .', 'w1 ready w2'],
    boxes: { app: 'client:Your code', sched: ['service:Scheduler', 'Looks only at the first task.'], clock: ['edge:Clock', 'Handed in from outside, so tests can move it.'], heap: ['cells:By time =', 'A heap: the earliest task is always in front.'], ready: ['queue:Ready to run', 'Tasks whose time has come.'], w1: 'service:Worker 1', w2: 'service:Worker 2' },
    wires: 'app-sched sched-clock sched-heap heap-ready ready-w1 ready-w2',
    flows: [
      { name: 'Wait and run', steps: [
        ['Add three tasks', 'For 10:05, 10:01 and 10:03. The heap keeps the earliest in front.', 'app>sched>heap=3 tasks', 'heap = *10:01 *10:03 *10:05; clock ok 10:00'],
        ['Sleep until 10:01', 'Not a loop that looks again and again. Just one alarm for the first task.', 'sched>clock=wake me 10:01', 'sched - sleeping'],
        ['10:01', 'Take the first one out and hand it to a worker.', 'clock>sched>heap>ready>w1=10:01', 'clock ok 10:01; heap = 10:03 10:05; w1 ok running'],
        ['Look at the new first one', 'Sleep again, until 10:03.', 'sched>clock=wake me 10:03', 'sched - sleeping; w1 ok done'],
      ] },
      { name: 'An earlier one', steps: [
        ['Sleeping until 10:03', 'Nothing to do until then.', 'sched>clock=wake me 10:03', 'heap = 10:03 10:05; clock ok 10:01'],
        ['A new task for 10:02', 'It lands in front. So the alarm must be set again, or it would be a minute late.', 'app>sched>heap=10:02', 'heap = *10:02 10:03 10:05'],
        ['New alarm', 'Now for 10:02.', '~sched>clock=wake me 10:02', 'sched ok alarm moved'],
      ] },
      { name: 'Every hour', steps: [
        ['A task that repeats', 'It is due now.', 'clock>sched>heap>ready>w2=backup', 'clock ok 11:00; heap = 12:30; w2 wait running'],
        ['Put it back for 12:00', 'Count from the planned time and not from now, or it gets later each day.', 'sched>heap=12:00', 'heap = *12:00 12:30'],
        ['It fails', 'The error stays in the worker. The scheduler goes on, and the next run is already planned.', '!ready>w2=error', 'w2 bad error; sched ok goes on'],
      ] },
    ],
  }),
  needs: ['Run a task once at a time', 'Run a task again and again', 'Cancel a task', 'A failing task must not stop the others', 'Wait without using the processor'],
  ask: ['How exact must it be: a second or a millisecond?', 'What if a task is still running when its next turn comes?', 'Must tasks survive a restart?', 'One machine or many?'],
  classes: [
    ['Scheduler', 'class', ['heap', 'clock'], ['at(time, run)', 'every(ms, run)', 'cancel(id)', 'tick()'], 'tick() runs all that is due and returns when to come back.'],
    ['Task', 'type', ['id, time, run', 'every?', 'cancelled'], [], ''],
    ['MinHeap', 'class', ['items'], ['push', 'pop', 'peek'], 'The smallest is in front. Adding and taking cost about log n steps.'],
  ],
  why: [
    ['A heap and not a sorted list', 'Adding to a sorted list moves many items. A heap needs about 20 steps for a million tasks.'],
    ['Cancel by a mark', 'Looking for a task in the middle of a heap is slow. Mark it, and throw it away when it reaches the front.'],
    ['tick() with a clock from outside', 'A test moves the time by an hour at once and looks at what ran.'],
  ],
  code: { text: `class MinHeap<T> {
  private a: T[] = [];
  constructor(private before: (x: T, y: T) => boolean) {}
  peek() { return this.a[0]; }
  push(x: T) {
    this.a.push(x);
    for (let i = this.a.length - 1; i > 0;) {                 // move up
      const parent = (i - 1) >> 1;
      if (!this.before(this.a[i], this.a[parent])) break;
      [this.a[i], this.a[parent]] = [this.a[parent], this.a[i]]; i = parent;
    }
  }
  pop() {
    const top = this.a[0], last = this.a.pop()!;
    if (this.a.length) {
      this.a[0] = last;
      for (let i = 0; ;) {                                    // move down
        let small = i;
        for (const child of [2 * i + 1, 2 * i + 2])
          if (child < this.a.length && this.before(this.a[child], this.a[small])) small = child;
        if (small === i) break;
        [this.a[i], this.a[small]] = [this.a[small], this.a[i]]; i = small;
      }
    }
    return top;
  }
}

type Task = { id: number; time: number; run: () => void; every?: number; cancelled?: boolean };

class Scheduler {
  private heap = new MinHeap<Task>((x, y) => x.time < y.time || (x.time === y.time && x.id < y.id));
  private tasks = new Map<number, Task>();
  private nextId = 1;
  constructor(private now: () => number) {}

  at(time: number, run: () => void, every?: number) {
    const task: Task = { id: this.nextId++, time, run, every };
    this.tasks.set(task.id, task);
    this.heap.push(task);
    return task.id;
  }
  every(ms: number, run: () => void) { return this.at(this.now() + ms, run, ms); }
  cancel(id: number) {
    const task = this.tasks.get(id);
    if (!task) return false;
    task.cancelled = true;                                    // thrown away when it reaches the front
    return this.tasks.delete(id);
  }

  tick(): number | undefined {                                // returns when to come back
    for (let t = this.heap.peek(); t && (t.cancelled || t.time <= this.now()); t = this.heap.peek()) {
      this.heap.pop();
      if (t.cancelled) continue;
      if (t.every) { t.time += t.every; this.heap.push(t); } else this.tasks.delete(t.id);
      try { t.run(); } catch (e) { console.log(this.now(), 'failed:', (e as Error).message); }
    }
    return this.heap.peek()?.time;
  }
}

let now = 0;
const s = new Scheduler(() => now);
s.at(50, () => console.log(now, 'mail'));
s.at(10, () => { throw new Error('no network'); });
const backup = s.every(30, () => console.log(now, 'backup'));
const never = s.at(40, () => console.log('never seen'));
s.cancel(never);
for (let next = s.tick(); next !== undefined && next <= 60; next = s.tick()) now = next;   // jump from task to task
s.cancel(backup);
console.log('left:', s.tick());`, out: `10 failed: no network
30 backup
50 mail
60 backup
left: undefined` },
  how: [
    ['The simplest version', 'Every second look at all tasks: is one due? It works, but a million tasks mean a million looks per second.'],
    ['Only the first one matters', 'If the earliest is not due yet, no other is. So keep them sorted by time and look at the front.'],
    ['Choose a heap', 'You need the smallest again and again, and new ones come in between. That is what a heap is made for.'],
    ['Sleep until then', 'Set one alarm for the first task. If an earlier one is added, set it again.'],
    ['Repeating tasks', 'When it runs, put it back with time + every. Not with now + every, or it drifts.'],
    ['Keep running apart from planning', 'The scheduler hands tasks to workers. A task of ten minutes must not hold up the others.'],
  ],
  oops: [
    ['while (true) { if (due) run(); }', 'This uses a whole processor core for waiting. Sleep until the time of the first task.'],
    ['Not waking up for an earlier task', 'A new task for 10:02 has to shorten the sleep until 10:03. This bug is found in many first solutions.'],
    ['One slow task blocks everything', 'Run tasks in a pool of workers and set a time limit.'],
  ],
  quiz: [
    ['Why is looking at the first task enough?', ['It is the earliest, so if it is not due, none is', 'The others are not ready', 'There is only one task'], 'This saves all the other looks.'],
    ['A task runs every 60 minutes. It was due at 11:00 and started at 11:02. When is the next one?', ['12:00', '12:02', '11:03'], 'Count from the plan, or it gets later and later.'],
    ['How do you cancel a task in the middle of the heap cheaply?', ['Mark it and skip it when it comes to the front', 'Build the heap again', 'Search from the end'], 'The mark costs one step.'],
  ],
  remember: ['Sorted by time, look only at the front.', 'Sleep, do not spin.', 'Plan from the planned time.'],
  questions: [
    ['How do tasks survive a restart?', 'Save them in a table with run_at and a state. At the start load what is due soon. Workers claim a row with a conditional update, so two never take the same one.'],
    ['How does this work on many machines?', 'Split tasks by id over the machines, or let all look into the same table with SELECT ... FOR UPDATE SKIP LOCKED. A task can still run twice after a crash, so make it safe to repeat.'],
    ['What if a run takes longer than the pause between runs?', 'Decide and say it: skip the next one, let it wait, or run both. Skipping is usually right for backups and reports.'],
    ['Is there something faster than a heap?', 'A timing wheel: a ring of slots, one for each tick. Adding costs one step. Good for very many short timeouts, such as in network servers.'],
  ],
  more: ['producer-consumer', 'command', 'queues', 'distributed-locks'],
});
