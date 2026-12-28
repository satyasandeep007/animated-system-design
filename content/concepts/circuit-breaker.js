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
  code: { title: 'The three states', text: `class Breaker {
  private failures = 0;
  private openUntil = 0;
  constructor(private limit: number, private restMs: number) {}

  call<T>(now: number, work: () => T, fallback: T): T {
    if (now < this.openUntil) return fallback; // open: do not even try
    try {
      const result = work();                   // closed, or a half open test
      this.failures = 0;
      return result;
    } catch {
      if (++this.failures >= this.limit) this.openUntil = now + this.restMs;
      return fallback;
    }
  }
}

const breaker = new Breaker(2, 1000);
let calls = 0;
const broken = () => { calls++; throw new Error('down'); };
for (const t of [0, 10, 20, 30]) breaker.call(t, broken, 'none');
console.log('real calls:', calls);
console.log(breaker.call(1500, () => 'suggestions', 'none'));`, out: `real calls: 2
suggestions` },
  questions: [
    ['How do you choose a timeout?', 'Look at how long the slowest 1% of good calls take and go a little above it. It must also be shorter than the timeout of whoever calls you.'],
    ['Where does the breaker keep its state?', 'Usually in the memory of each server. That is simple, and each server learns on its own within seconds.'],
    ['Which errors should count?', 'Timeouts and 5xx errors. A 404 or a 400 means the service is fine.'],
  ],
  more: ['rate-limiting', 'idempotency', 'microservices', 'observability'],
});
