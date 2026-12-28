lesson({
  id: 'rate-limiting', title: 'Rate limiting', line: 'Stop one caller from using up everything',
  idea: 'Give every caller a budget. Spend it slowly or in a burst, but not more than it holds.',
  stage: sketch({
    label: 'A token bucket deciding which requests may pass',
    map: ['app limiter api', '. bucket .'],
    boxes: { app: 'client:Caller', limiter: ['edge:Limiter', 'Runs in the gateway. It asks the bucket of this caller before letting a request through.'], bucket: ['cells:Tokens = *1 *1 *1 *1 *1', 'Kept in Redis, so all gateways share the same count.'], api: 'service:API' },
    wires: 'app-limiter limiter-api limiter-bucket',
    flows: [
      { name: 'Token bucket', steps: [
        ['Five tokens in the bucket', 'Each request costs one. One new token arrives every second, up to five.', '', 'bucket = *1 *1 *1 *1 *1'],
        ['A burst of three', 'All pass at once. Short bursts are fine.', 'app>limiter>api=3 requests', 'bucket = *1 *1 _ _ _; api ok 3 done'],
        ['Three more', 'Two pass. The third finds an empty bucket.', 'app>limiter>api=2 pass | !app>limiter=1 does not', 'bucket = _ _ _ _ _; app bad 429'],
        ['Come back later', 'The reply says how many seconds to wait. A good client listens.', '!limiter>app=wait 1 s', 'app wait waiting'],
        ['A second later', 'One token has dropped in, so one request passes.', 'app>limiter>api=1 request', 'bucket = _ _ _ _ _; app ok; api ok'],
      ] },
      { name: 'Fixed window', steps: [
        ['Five per minute, counted per clock minute', 'Simple: one counter that goes back to zero.', '', 'bucket = 0/5'],
        ['Five requests at 12:00:59', 'Allowed.', 'app>limiter>api=5 requests', 'bucket = ~5/5'],
        ['Five more at 12:01:00', 'A new minute, a new counter. Ten requests in two seconds went through.', '!app>limiter>api=5 requests', 'bucket = !5/5; api bad 10 in 2 s'],
        ['A sliding window fixes it', 'Count part of the last minute too, so the edge of a minute gives no advantage.', '', 'bucket = *5/5; api ok'],
      ] },
    ],
  }),
  points: [
    ['Token bucket', 'Allows bursts up to the bucket size and a steady rate after that. The usual choice.'],
    ['Leaky bucket', 'Requests wait in line and leave at a steady speed. Smooth output, but adds waiting.'],
    ['Fixed window', 'One counter per minute. Tiny, but allows double at the edge.'],
    ['Sliding window', 'Counts the last 60 seconds. Fairer, for a little more memory.'],
  ],
  use: ['Public APIs, login pages and anything expensive', 'Different limits per user, per IP and per action', 'Fair sharing between customers'],
  avoid: ['Only limiting by IP. A whole office can share one', 'Read, then write, in two steps. Two servers can both take the last token', 'A plain 429 with no hint when to try again'],
  say: 'The gateway runs a token bucket per API key in Redis. Checking and taking a token is one atomic script, so gateways cannot overspend. If Redis is down I let normal traffic through with a rough local limit, but keep login strict.',
  code: { title: 'Token bucket', text: `class TokenBucket {
  private tokens: number;
  private last = 0;
  constructor(private size: number, private perSecond: number) { this.tokens = size; }

  allow(now: number) { // now is in seconds
    this.tokens = Math.min(this.size, this.tokens + (now - this.last) * this.perSecond);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

const bucket = new TokenBucket(3, 1);
console.log([0, 0, 0, 0, 1, 1].map(t => bucket.allow(t) ? 'ok' : '429').join(' '));`, out: 'ok ok ok 429 ok 429' },
  questions: [
    ['How do several gateways share a limit?', 'Keep the count in Redis and change it with one atomic script. For very high traffic, give each gateway a small share and sync now and then.'],
    ['Fail open or fail closed?', 'If the limiter itself breaks, normal pages should stay open. Login, codes and payments should be strict, because an attacker may be the reason it broke.'],
    ['How is this different from load shedding?', 'Rate limits are about one caller. Load shedding drops less important work from everyone when the whole system is too busy.'],
  ],
  more: ['rate-limiter', 'api-gateway', 'circuit-breaker'],
});
