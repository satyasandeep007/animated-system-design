lesson({
  id: 'bulkheads', title: 'Bulkheads, load shedding and backpressure', line: 'Keep one overloaded part from sinking the rest',
  idea: 'Give each dependency or kind of work its own limited pool, drop low value work when full, and tell senders to slow down instead of queueing for ever.',
  stage: sketch({
    label: 'An API with separate pools for payments and reports',
    map: ['users api pay', '. . report'],
    boxes: { users: 'client:Users', api: ['service:API', '200 threads, split into pools.'], pay: ['state:Pay pool: 150', 'Only for payment calls.'], report: ['state:Report pool: 50', 'Only for report calls.'] },
    wires: 'users-api api-pay api-report',
    flows: [
      { name: 'With bulkheads', steps: [
        ['The report service gets slow', 'Each report call now waits 20 seconds.', '~users>api>report=reports', 'report wait slow'],
        ['Its pool fills up', 'All 50 report threads are waiting.', '~users>api>report=more reports', 'report bad 50 / 50 busy'],
        ['Extra reports are refused', 'Fast "try later" instead of waiting.', '!users>api=503 for reports', 'report bad shedding'],
        ['Payments are fine', 'They have their own 150 threads.', 'users>api>pay=pay 500', 'pay ok fast'],
      ] },
      { name: 'Without them', steps: [
        ['One shared pool', 'Report calls take thread after thread.', '~users>api>report=reports', 'api wait 200 busy'],
        ['Payments wait too', 'Nothing is left for the important work.', '!users>api>pay=pay 500', 'pay down no threads; api down'],
      ] },
    ],
  }),
  points: [
    ['Bulkhead', 'Separate pools of threads, connections or servers per dependency or customer type.'],
    ['Load shedding', 'When full, refuse low value work fast so high value work still runs.'],
    ['Backpressure', 'Tell the sender to slow down, such as a full queue or a 429, instead of buffering without end.'],
    ['Bounded queues', 'Every queue needs a size limit, or it turns a spike into memory death.'],
  ],
  use: ['One process calling several dependencies of different importance', 'Mixed traffic: payments and reports, paid and free users', 'Spikes that are bigger than you can buy capacity for'],
  avoid: ['Pools so small that normal peaks are refused', 'Shedding the work that pays the bills'],
  say: 'Payments and reports have separate connection pools, so a slow report service cannot block payments. When the report pool is full we return 503 fast, and queues are bounded so a spike slows producers instead of filling memory.',
  story: [
    ['🚢', 'A ship hull', 'It is split into sealed rooms called bulkheads.'],
    ['💧', 'One room floods', 'Water fills that room only, and the ship stays up.'],
    ['🚪', 'A busy restaurant', 'When full, the host says "45 minutes" at the door instead of seating everyone at once.'],
  ],
  link: 'The sealed rooms are separate pools, the host at the door is load shedding, and asking guests to wait outside is backpressure.',
  why: 'Most outages spread: one slow dependency holds every thread, and then the whole service is down. Unbounded queues turn a short spike into minutes of delay and out-of-memory crashes. Limits that split capacity and refuse early keep the important part alive.',
  how: [
    ['List what you call', 'Payments, reports, search, each with how important it is.'],
    ['Give each its own pool', 'Threads or connections with a fixed size.'],
    ['Bound every queue', 'When full, refuse or block the sender.'],
    ['Shed by priority', 'Under load, drop reports and free users first.'],
    ['Return a clear signal', '429 or 503 with Retry-After, so clients back off.'],
  ],
  example: ['Sizing the pools', ['The API has 200 threads and gets 100 payment calls a second, each 0.5 s.', 'Payments need about 100 x 0.5 = 50 threads, so give them 150 for spikes.', 'Reports get the other 50.', 'If reports hang, at most 50 threads wait.', 'Payments keep their 150 and stay fast.']],
  real: [
    ['Resilience libraries', 'Resilience4j and Polly have bulkhead settings next to circuit breakers.'],
    ['Cell based systems', 'Customers are split into cells so one bad customer hurts only one cell.'],
    ['Streams', 'Reactive streams and TCP both have backpressure built in.'],
  ],
  words: [
    ['Bulkhead', 'An isolated pool that limits how far a failure spreads.'],
    ['Load shedding', 'Refusing some work on purpose when overloaded.'],
    ['Backpressure', 'A signal that makes a sender slow down.'],
    ['Bounded queue', 'A queue with a maximum size.'],
  ],
  oops: [
    ['An unbounded queue "just in case"', 'It hides overload until memory runs out. Set a limit.'],
    ['One pool for everything', 'The least important dependency can take all of it.'],
  ],
  quiz: [
    ['What does a bulkhead protect?', ['Other work from one slow dependency', 'Data from attackers', 'Disk space'], 'Each pool can only use its own share.'],
    ['What is load shedding?', ['Refusing low value work when full', 'Adding servers', 'Deleting data'], 'It keeps important work running.'],
    ['Why bound queues?', ['So a spike slows senders instead of using all memory', 'To make them faster', 'To keep order'], 'A full queue is backpressure.'],
  ],
  remember: ['Separate pools per dependency.', 'Refuse low value work early.', 'Every queue gets a limit.'],
  questions: [
    ['Bulkhead or circuit breaker?', 'Use both. The breaker stops calling a broken service. The bulkhead limits how much of you it can hold while it is slow.'],
    ['What do you shed first?', 'Work nobody is waiting for or that can be redone: reports, analytics, free tier traffic. Never money movement.'],
  ],
  more: ['circuit-breaker', 'rate-limiting', 'queues', 'retries'],
});
