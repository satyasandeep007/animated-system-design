lesson({
  id: 'observability', title: 'Observability', line: 'Know that it is broken before your users tell you',
  idea: 'Metrics tell you something is wrong, traces tell you where, and logs tell you why.',
  stage: sketch({
    label: 'A request passing through services that send metrics, traces and logs',
    map: ['user gateway orders pay', '. metrics traces logs'],
    tall: ['user gateway metrics', 'orders . traces', 'pay . logs'],
    boxes: { user: 'client:User', gateway: 'edge:Gateway', orders: 'service:Orders', pay: 'service:Payments', metrics: ['store:Metrics', 'Numbers over time. Cheap to keep, good for graphs and alerts.'], traces: ['store:Traces', 'The path of one request, with the time spent in each service.'], logs: ['store:Logs', 'What happened, in words and fields.'] },
    wires: 'user-gateway gateway-orders orders-pay ?gateway-metrics ?orders-traces ?pay-logs ?orders-metrics ?pay-metrics ?pay-traces',
    flows: [
      { name: 'Find a problem', steps: [
        ['Every request gets an id', 'The gateway makes trace id T9 and every service passes it on.', 'user>gateway>orders>pay=T9', 'gateway ok; orders ok; pay wait slow'],
        ['Metrics raise the alarm', 'The slowest 1% of orders went from 300 ms to 4 s.', '!gateway>metrics=4 s', 'metrics bad p99 is 4 s'],
        ['A trace shows where', 'Request T9: gateway 5 ms, orders 20 ms, payments 3.9 s.', 'pay>traces=T9', 'traces wait payments 3.9 s'],
        ['The logs say why', 'Search for T9: "waiting for a database connection, pool is full".', 'pay>logs=T9', 'logs ok pool is full'],
        ['Fix it and watch', 'The same graph tells you that it worked.', 'gateway>metrics=300 ms', 'metrics ok p99 300 ms; pay ok; traces ok'],
      ] },
    ],
  }),
  points: [
    ['Four golden signals', 'How long, how many, how many errors, and how full. Start with these for every service.'],
    ['Percentiles', 'p99 = 2 s means 1 in 100 requests takes 2 seconds or more. An average hides those people.'],
    ['SLO and error budget', 'Promise 99.9% and you may be down about 43 minutes in 30 days. When it is used up, stop adding features and fix things.'],
    ['Alert on pain', 'Wake someone when users are affected, not when a processor is at 80%.'],
  ],
  use: ['From the first day. Adding it during an outage is too late', 'A dashboard per service and one for the whole journey of a user', 'One id that ties metrics, traces and logs together'],
  avoid: ['Passwords, tokens or personal data in logs', 'Alerts nobody acts on. People learn to ignore them all', 'User ids as metric labels. Millions of series will break the metrics system'],
  say: 'Each service reports rate, errors and duration. A trace id goes through every call and into every log line. I alert on the promise to users, for example "99.9% of orders succeed", and on the age of the oldest message in each queue.',
  questions: [
    ['Do you keep every trace?', 'No. Keep all slow and failed ones and a small sample of the rest.'],
    ['What is the difference between SLI, SLO and SLA?', 'SLI is the measurement. SLO is your own target. SLA is the promise in a contract, with a penalty.'],
    ['How do you add the times of several services?', 'You cannot add percentiles. Measure the whole journey as well as each part.'],
  ],
  more: ['microservices', 'circuit-breaker', 'queues'],
});
