lesson({
  id: 'latency', title: 'Latency and throughput', line: 'How long one takes, and how many fit',
  idea: 'Latency is the wait of one request. Throughput is how many get done per second. A full system makes everybody wait.',
  stage: sketch({
    label: 'Requests waiting in front of an app that can do four at a time',
    map: ['users line app db'],
    tall: ['users', 'line', 'app', 'db'],
    boxes: { users: 'client:Users', line: ['queue:Waiting line', 'It is there in every system, even when nobody drew it.'], app: ['service:App', 'Has 4 workers. Each request takes 100 ms, so 40 a second fit.'], db: ['store:Database', 'Most of the 100 ms is spent here.'] },
    wires: 'users-line line-app app-db',
    flows: [
      { name: 'Quiet', steps: [
        ['10 requests a second', 'There is always a free worker.', 'users>line>app=10 a second', 'line ok empty; app ok 25% busy'],
        ['Each takes 100 ms', 'Latency is only the work itself.', 'app>db>app=100 ms', 'users ok wait 100 ms'],
      ] },
      { name: 'Nearly full', steps: [
        ['36 requests a second', 'They do not come evenly. Sometimes five come at once.', 'users>line>app=36 a second', 'app wait 90% busy; line wait short line'],
        ['Now some wait', 'The work is still 100 ms, but there is waiting on top.', 'app>db>app=100 ms', 'users wait 200 to 400 ms'],
        ['Throughput is great', 'Nearly every worker is busy. But for users it already feels slow.', '', 'app wait 36 done a second'],
      ] },
      { name: 'Too much', steps: [
        ['50 requests a second', 'Only 40 fit, so 10 more wait each second.', '!users>line=50 a second', 'app bad 100% busy; line bad +10 a second'],
        ['After one minute', '600 are waiting. The last one waits 15 seconds.', '', 'line bad 600 waiting; users bad 15 s'],
        ['A second app server', 'Now 80 a second fit. The line gets shorter again.', 'users>line>app=50 a second', 'app ok 80 fit; line ok emptying; users ok soon 100 ms'],
      ] },
    ],
  }),
  points: [
    ['Look at percentiles', 'p50 is the middle one. p99 is the slow end: one in a hundred waits longer.'],
    ['Leave room', 'Plan for 60 to 70% busy at the peak. Above 80% the waiting grows very fast.'],
    ['Availability', 'The share of time in which it works. 99.9% means 43 minutes down in 30 days.'],
    ['Parts in a row', 'Their times add up, and so do their failures.'],
  ],
  use: ['Setting goals: "p99 under 300 ms at 2,000 a second"', 'Working out how many servers you need', 'Finding what to improve first'],
  avoid: ['Averages. They hide the slow ones', 'Running at 95% to save money', 'Promising 99.99% while you depend on something with 99.9%'],
  say: 'My goal is a p99 under 300 ms at 2,000 requests a second. One request takes 50 ms of a worker, so I need about 100 busy workers. I plan for 60% load, so around 170. And I add a second zone, because one alone cannot give 99.95%.',
  story: [
    ['🛒', 'The checkout', 'Paying takes one minute. That is always so.'],
    ['🧍🧍🧍', 'The line in front', 'With five people before you, you wait five more minutes, though the cashier is just as fast.'],
    ['➕', 'Open a second till', 'Paying still takes a minute, but twice as many people get through and the line disappears.'],
  ],
  link: 'One minute is the service time, waiting plus paying is latency, and people per hour is throughput. A second till is scaling out.',
  why: '"It must be fast and handle a lot" is not a goal anyone can check. With latency, throughput and availability you can put numbers on it. The interviewer wants these numbers, because every later choice, from cache to sharding, is made to reach them.',
  how: [
    ['Latency: from question to answer', 'Network, waiting in line, work, network back. Ask always: which part is the largest?'],
    ['Throughput: how many per second', 'Workers divided by time for each. 4 workers with 0.1 s each make 40 a second.'],
    ['Little\'s law', 'Requests inside = arrivals per second x time for each. 2,000 a second x 0.05 s = 100 at the same moment. So you need at least 100 workers.'],
    ['Near full, waiting explodes', 'As a rule of thumb, at 50% load you wait about as long as the work takes, at 90% about nine times as long.'],
    ['Availability in numbers', 'In a row they multiply: 0.999 x 0.999 = 0.998. Side by side the failures multiply: two that each fail 1% of the time are both down only 0.01% of the time.'],
  ],
  example: ['How many servers?', ['Peak: 3,000 requests a second. Each keeps a worker busy for 40 ms.', 'Inside at any time: 3,000 x 0.04 = 120.', 'One server has 32 workers. 120 / 32 = 3.75, so 4 just to survive.', 'At 60% load: 120 / 0.6 = 200 workers, so 7 servers.', 'Plus one, so that one may break: 8 servers.']],
  real: [
    ['Numbers to know', 'Memory 100 ns, SSD 0.1 ms, same data centre 0.5 ms, another continent 150 ms.'],
    ['One page, 50 calls', 'If each is slow 1% of the time, 40% of the pages contain a slow one. That is why p99 matters.'],
    ['Batches', 'Sending 100 rows together gives more throughput and more latency for the first row.'],
  ],
  words: [
    ['Latency', 'The time one request takes.'],
    ['Throughput', 'How many requests are done per second.'],
    ['p99', '99 of 100 requests are faster than this.'],
    ['Utilisation', 'How busy something is, in percent.'],
  ],
  oops: [
    ['"More servers make each request faster"', 'Only if it was waiting in line. The work itself takes as long as before.'],
    ['"Average 80 ms, so we are fine"', 'Show p95 and p99. The slow ones are often your largest customers.'],
  ],
  quiz: [
    ['200 requests arrive each second and each takes 0.5 s. How many are inside at one time?', ['100', '400', '200'], '200 x 0.5 = 100. That is Little\'s law.'],
    ['Three services in a row are each up 99.9%. What about all three?', ['About 99.7%', '99.9%', '99.99%'], '0.999 x 0.999 x 0.999 is 0.997. Each part takes a little away.'],
    ['A system is 95% busy and slow. What helps most?', ['More workers or less work', 'A faster screen', 'Waiting'], 'Nearly all of the time is spent in the line.'],
  ],
  remember: ['Latency is one, throughput is many.', 'Arrivals x time = how many are inside.', 'Stay under about 70% busy.'],
  questions: [
    ['How do you make latency smaller?', 'First find the largest part. Then come closer (CDN, region), do less (cache, index), do it side by side, or do it later (queue).'],
    ['Can you have high throughput and high latency?', 'Yes. A truck full of hard disks moves an enormous amount of data, but the first byte takes a day.'],
    ['How do you reach 99.99%?', 'Four minutes a month. No single part may stop everything, switching over must happen without people, and releases must not cause downtime.'],
    ['What is the difference between SLA, SLO and SLI?', 'The SLI is what you measure, the SLO is your own goal, and the SLA is the promise to customers with a penalty. The SLO should be stricter than the SLA.'],
  ],
  more: ['estimation', 'scaling', 'observability', 'web-request'],
});
