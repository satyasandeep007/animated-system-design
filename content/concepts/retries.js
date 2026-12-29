lesson({
  id: 'retries', title: 'Retries done right', line: 'Try again, but not all at once and not for ever',
  idea: 'A retry can turn a short hiccup into an outage. Retry only what is safe, wait longer each time with some chance added, keep a budget, and retry at one layer only.',
  stage: sketch({
    label: 'Many clients retrying against a service that just recovered',
    map: ['c1 . svc', 'c2 lb db', 'c3 . .'],
    tall: ['c1 c2 c3', '. lb .', 'svc db .'],
    boxes: { c1: 'client:Client 1', c2: 'client:Client 2', c3: 'client:Client 3', lb: 'edge:Load balancer', svc: ['service:Orders', 'Just came back after a short failure.'], db: ['store:Database', 'Can serve 1,000 a second.'] },
    wires: 'c1-lb c2-lb c3-lb lb-svc svc-db',
    flows: [
      { name: 'Retry storm', steps: [
        ['The service hiccups for 2 seconds', 'Every request in that time fails.', '!c1>lb>svc=error | !c2>lb>svc=error | !c3>lb>svc=error', 'svc down'],
        ['Everyone retries at once, every 100 ms', 'Three times the normal load arrives the moment it comes back.', '!c1>lb>svc=retry | !c2>lb>svc=retry | !c3>lb>svc=retry', 'svc bad 3x load; db bad slow'],
        ['It falls over again', 'The retries keep it down. The hiccup became an outage.', '!svc>db=too much', 'db down; svc down'],
      ] },
      { name: 'Backoff, jitter and a budget', steps: [
        ['The same hiccup', 'Requests fail.', '!c1>lb>svc=error | !c2>lb>svc=error', 'svc down'],
        ['Each client waits a different time', '100 ms, 200, 400 and so on, each with a random part, so retries spread out.', '~c1>lb>svc=after 140 ms | ~c3>lb>svc=after 380 ms', 'svc wait spread out'],
        ['A budget stops the flood', 'Retries may be at most 10% of requests. Past that, fail fast.', '!c2>lb=give up', 'c2 bad error shown; svc ok recovering'],
        ['The service recovers', 'Normal load plus a few retries.', 'c1>lb>svc>db=ok', 'svc ok; db ok'],
      ] },
    ],
  }),
  points: [
    ['Retry only what can fail for a moment', 'Timeouts, 503, connection reset. Never a 400 or a "not enough money".'],
    ['Retry only what is safe to repeat', 'Reads, and writes with an idempotency key. A plain POST may run twice.'],
    ['Exponential backoff with jitter', 'Each wait doubles, up to a cap, and a random part spreads clients apart.'],
    ['One layer retries', 'If the app, the client library and the proxy all retry 3 times, one request becomes 27.'],
    ['Retry budget', 'Retries may add at most about 10% to the load. When the budget is used up, fail fast.'],
  ],
  use: ['Short network hiccups and overloaded servers', 'Calls with an idempotency key', 'Background jobs, with longer waits and a dead letter list at the end'],
  avoid: ['Retrying errors that will never succeed', 'Retrying a non-idempotent write without a key', 'Retrying inside a held database transaction'],
  say: 'I retry only temporary errors and only calls that are safe to repeat, usually with an idempotency key. Waits grow exponentially with full jitter, there is a cap on tries and a retry budget per client, and only one layer retries. A circuit breaker stops retries when the other side is clearly down.',
  code: { title: 'Full jitter', text: `// wait = random number between 0 and min(cap, base * 2^attempt)
function waitMs(attempt: number, base = 100, cap = 10_000): number {
  return Math.random() * Math.min(cap, base * 2 ** attempt);
}
// attempt 0: up to 100 ms, 1: up to 200, 2: up to 400 ... never above 10 s` },
  story: [
    ['📞', 'A busy line', 'You call a shop and the line is busy. So are a hundred other people.'],
    ['🔁', 'Everyone redials at once', 'They all hang up and call again right away. The line stays busy for everyone.'],
    ['🎲', 'Wait a bit, a bit longer, by chance', 'If each person waits a random while, and longer each time, the calls spread out and most get through.'],
  ],
  link: 'The callers are clients, the busy line is an overloaded service, and the random, growing wait is exponential backoff with jitter.',
  why: 'Networks and servers fail for short moments all the time, so retrying is right. But retries add load exactly when a service is weakest, and many clients retrying in step can keep it down. Good retries help with hiccups and get out of the way during real outages.',
  how: [
    ['Decide if the error is temporary', 'A timeout or 503, yes. A validation error or 404, no.'],
    ['Make the call safe to repeat', 'Send an idempotency key with every write.'],
    ['Wait, growing and random', 'Double the wait each time up to a cap, and pick a random time below it.'],
    ['Stop in time', 'A maximum number of tries, and a total deadline for the whole request.'],
    ['Keep a budget and one layer', 'Retries above a share of traffic fail fast. Only one layer of the stack retries.'],
  ],
  example: ['Three tries with full jitter, base 100 ms', ['Try 1 fails with 503.', 'Wait a random time up to 200 ms, here 120 ms. Try 2 fails.', 'Wait up to 400 ms, here 310 ms. Try 3 works.', 'Total extra time: 430 ms. Another client picked 40 ms and 250 ms, so they did not collide.', 'Had all three failed, the caller gets the error and the circuit breaker counts it.']],
  real: [
    ['Cloud SDKs', 'Most retry throttling and 5xx errors with exponential backoff and jitter by default.'],
    ['Payment calls', 'Retried with the same idempotency key, so the provider refuses a second charge.'],
    ['Job queues', 'Failed jobs wait minutes, then hours, then go to a dead letter list.'],
  ],
  words: [
    ['Exponential backoff', 'Each wait is a multiple of the one before.'],
    ['Jitter', 'A random part added to the wait, so clients do not retry in step.'],
    ['Retry storm', 'So many retries that they keep a recovering service down.'],
    ['Retry budget', 'A cap on retries as a share of normal requests.'],
  ],
  oops: [
    ['Retrying every 100 ms for ever', 'Grow the waits, add jitter and stop after a few tries.'],
    ['Retries in three layers', 'One failure becomes many calls. Pick one layer.'],
    ['Retrying a payment without a key', 'It may charge twice. Same key on every try.'],
  ],
  quiz: [
    ['Why add jitter?', ['So clients do not all retry at the same moment', 'To make each retry faster', 'To use less memory'], 'Without it, clients that failed together retry together.'],
    ['Which error should you not retry?', ['400 Bad Request', '503 Service Unavailable', 'A timeout'], 'The same bad request will fail again.'],
    ['App, library and proxy each retry 3 times. How many calls can one request become?', ['27', '9', '3'], 'Three times three times three.'],
  ],
  remember: ['Retry temporary errors on safe calls only.', 'Backoff with jitter, a cap and a budget.', 'One layer retries.'],
  questions: [
    ['How do retries and circuit breakers work together?', 'Retries handle short hiccups. When failures pass a level, the breaker opens and stops calls, including retries, until a test call works.'],
    ['What is a hedged request?', 'Sending a second copy of a slow read to another server after a short wait, and using the first answer. Good for tail latency, only for reads or idempotent calls.'],
    ['How long should the overall deadline be?', 'Shorter than the caller\'s own timeout, so the caller still gets a clear answer. Pass the deadline down so lower services stop work that nobody waits for any more.'],
  ],
  more: ['circuit-breaker', 'idempotency', 'cache-stampede', 'rate-limiting'],
});
