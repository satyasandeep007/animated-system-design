lesson({
  id: 'circuit-breaker', title: 'Circuit breaker and retries', line: 'Stop calling a service that is already down',
  idea: 'Waiting for a broken service can break you too. After a few failures, stop asking for a while and answer without it.',
  stage: sketch({
    label: 'A shop calling a recommendation service through a circuit breaker',
    map: ['user shop breaker recs'],
    tall: ['user shop', 'recs breaker'],
    boxes: { user: 'client:Shopper', shop: ['service:Shop', 'The page can be shown without recommendations.'], breaker: ['state:Breaker: closed', 'Closed lets calls through. Open refuses them at once. Half open lets one through as a test.'], recs: ['service:Suggestions', 'Nice to have.'] },
    wires: 'user-shop shop-breaker breaker-recs',
    flows: [
      { name: 'Without it', steps: [
        ['Suggestions become slow', 'Each call now takes 30 seconds.', '~user>shop>breaker>recs=30 s', 'recs wait very slow'],
        ['The shop waits', 'Every waiting page holds a connection and some memory.', '~user>shop>breaker>recs=more', 'shop wait 200 waiting'],
        ['Now the shop is down too', 'A small extra feature has taken down the whole shop.', '!user>shop=no answer', 'shop down full; user bad error'],
      ] },
      { name: 'With it', steps: [
        ['A short timeout', 'Give up after 300 ms and show the page without suggestions.', '!shop>breaker>recs=timeout', 'breaker wait 1 failure; user ok page shown'],
        ['Too many failures', 'Half of the last 20 calls failed. The breaker opens.', '!shop>breaker>recs=timeout', 'breaker bad open; recs down'],
        ['Fail at once', 'No waiting, no calls. The broken service gets some rest.', '!shop>breaker=no', 'shop ok fast; user ok no suggestions'],
        ['Test after 30 seconds', 'Half open: let one call through.', '~shop>breaker>recs=one test', 'breaker wait half open; recs wait'],
        ['It works, so close', 'Traffic returns. If the test had failed, it would stay open for another 30 seconds.', 'recs>breaker>shop=ok', 'breaker ok closed; recs ok'],
      ] },
      { name: 'Retries done right', steps: [
        ['A small hiccup', 'One call failed. Trying once more is sensible.', '!shop>breaker>recs=error', 'recs wait hiccup'],
        ['Wait, and a bit longer each time', '100 ms, then 200, then 400, each plus a random part so that not everyone returns together.', '~shop>breaker>recs=after 100 ms', 'recs ok'],
        ['Never retry on every level', 'If three services each try 3 times, one click becomes 27 calls. Retry in one place only.', '!shop>breaker>recs=27 calls', 'recs bad retry storm'],
      ] },
    ],
  }),
  points: [
    ['Timeout', 'The most important setting. Every call over the network needs one.'],
    ['Retry', 'Only for errors that may pass, only when repeating is safe, and with growing random waits.'],
    ['Breaker', 'Closed, open, half open. It protects you and gives the other side time to recover.'],
    ['Bulkhead', 'Give each dependency its own small pool, so one slow service cannot use up all connections.'],
  ],
  use: ['Every call to another service or company', 'Features the page can live without', 'With a sensible fallback: an old value, a default or nothing'],
  avoid: ['A default timeout of a minute, or none', 'Retrying a payment with no idempotency key', 'A fallback that nobody has ever tested'],
  say: 'Each outside call has a timeout, at most two retries with random backoff, and a circuit breaker. If suggestions are down, the page loads without them. For payments there is no fallback, so we show a clear "pending" state.',
  code: { title: 'The three states', text: `// Stops calling a service that is broken, and tries again later.
class CircuitBreaker {
  private limit: number;
  private restMs: number;
  private failures: number;
  private openUntil: number;

  constructor(limit: number, restMs: number) {
    this.limit = limit;
    this.restMs = restMs;
    this.failures = 0;
    this.openUntil = 0;
  }

  // Run the work, or give the fallback when it is not worth trying.
  call(now: number, work: () => string, fallback: string) {
    if (now < this.openUntil) return fallback; // open: do not even try

    try {
      const result = work(); // closed, or a half open test
      this.failures = 0;
      return result;
    } catch (err) {
      this.failures++;
      if (this.failures >= this.limit) this.openUntil = now + this.restMs;
      return fallback;
    }
  }
}

const breaker = new CircuitBreaker(2, 1000);
let calls = 0;

// A service that always fails, and counts how often it was really called.
const brokenService = () => {
  calls++;
  throw new Error("down");
};

for (const time of [0, 10, 20, 30]) {
  breaker.call(time, brokenService, "none");
}
console.log("real calls:", calls);

// Later the service is healthy again
console.log(breaker.call(1500, () => "suggestions", "none"));`, out: `real calls: 2
suggestions` },
  story: [
    ['🔌', 'The fuse box at home', 'A broken toaster draws too much power. The fuse jumps out and your house does not burn.'],
    ['🌙', 'Everything else still works', 'The kitchen is dark, but the rest of the house has light.'],
    ['🔁', 'Try it carefully', 'After a while you push the fuse back in. If it holds, good. If it jumps out again, wait longer.'],
  ],
  link: 'The toaster is a broken service. A fuse that is out is an open breaker. Pushing it back to test is half open.',
  why: 'If a service you call is slow, your requests wait for it. Waiting requests hold threads and memory. Soon you have none left, and then you are broken too, and so are those who call you. One small failure brings everything down. A breaker stops calling and answers right away with something else.',
  how: [
    ['Set a timeout first', 'Never wait without a limit. If 99% of answers come in 200 ms, give up after perhaps 500 ms.'],
    ['Closed: all normal', 'Calls go through, and the breaker counts how many fail.'],
    ['Open: stop asking', 'If more than half of the last calls failed, calls are refused at once for, say, 30 seconds. The sick service gets time to recover.'],
    ['Half open: a small test', 'After 30 seconds a few calls may try. They work? Close it. They fail? Open for longer.'],
    ['Have a plan B', 'Show popular items instead of personal ones, show the last known value, or say honestly that this part is not available.'],
    ['Retry with care', 'Only for errors that may go away, at most two or three times, and with a growing, random wait.'],
  ],
  example: ['Why one slow service kills another', ['The shop has 200 threads and gets 100 requests a second.', 'Normally a request takes 0.1 s, so 10 threads are busy.', 'Now the review service hangs and every call waits 30 s.', 'After 2 seconds all 200 threads are waiting. The whole shop is down because of reviews.', 'With a breaker: no reviews on the page, everything else works.']],
  real: [
    ['Resilience4j, Polly', 'Ready libraries for Java and .NET. Netflix made the idea popular with Hystrix.'],
    ['Envoy, Istio', 'Do it outside your code, next to each service.'],
    ['Payment companies', 'If one is failing, new payments go to a second one.'],
  ],
  words: [
    ['Timeout', 'How long you wait before you give up.'],
    ['Exponential backoff', 'Waiting 1, 2, 4, 8 seconds between tries.'],
    ['Bulkhead', 'Separate pools, so one slow neighbour cannot use up all threads.'],
    ['Cascading failure', 'One part fails and pulls down the next, and the next.'],
  ],
  oops: [
    ['Three retries in each of three layers', 'That is 3 x 3 x 3 = 27 calls to a service that is already sick. Retry in one layer only.'],
    ['Counting 404 as a failure', '"Not found" is a healthy answer. Count timeouts and 5xx.'],
  ],
  quiz: [
    ['What does an open breaker do?', ['Refuses calls at once', 'Lets all calls through', 'Restarts the service'], 'Failing fast frees your threads and gives the other side a rest.'],
    ['Why add a random part to the wait before a retry?', ['So not everybody comes back at the same moment', 'To confuse attackers', 'To make it faster'], 'Otherwise all clients hit the recovering service together.'],
    ['What comes first?', ['A timeout', 'A breaker', 'A retry'], 'Without a timeout a call may hang for ever, and nobody would count it as failed.'],
  ],
  remember: ['Timeout, then retry with care, then breaker.', 'Closed works, open refuses, half open tests.', 'Always have a plan B.'],
  questions: [
    ['How do you choose a timeout?', 'Look at how long the slowest 1% of good calls take and go a little above it. It must also be shorter than the timeout of whoever calls you.'],
    ['Where does the breaker keep its state?', 'Usually in the memory of each server. That is simple, and each server learns on its own within seconds.'],
    ['Which errors should count?', 'Timeouts and 5xx errors. A 404 or a 400 means the service is fine.'],
  ],
  more: ['rate-limiting', 'idempotency', 'microservices', 'observability'],
});
