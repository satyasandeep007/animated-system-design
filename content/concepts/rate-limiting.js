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
  code: { title: 'Token bucket', text: `// Each request takes a token. New ones drip in all the time.
class TokenBucket {
  private size: number;
  private perSecond: number;
  private tokens: number;
  private lastRefill: number;

  constructor(size: number, perSecond: number) {
    this.size = size;
    this.perSecond = perSecond;
    this.tokens = size; // the bucket starts full
    this.lastRefill = 0;
  }

  // Fill up for the time that has passed, then take one. "now" is in seconds.
  allow(now: number) {
    const newTokens = (now - this.lastRefill) * this.perSecond;
    this.tokens = Math.min(this.size, this.tokens + newTokens);
    this.lastRefill = now;

    if (this.tokens < 1) return false;
    this.tokens--;
    return true;
  }
}

const bucket = new TokenBucket(3, 1);
const answers: string[] = [];

for (const second of [0, 0, 0, 0, 1, 1]) {
  answers.push(bucket.allow(second) ? "ok" : "429");
}
console.log(answers.join(" "));`, out: 'ok ok ok 429 ok 429' },
  story: [
    ['🪣', 'A bucket of coins', 'Every guest at the arcade gets a bucket that holds 10 coins. Each game costs one.'],
    ['💧', 'It fills up slowly', 'Every second one new coin drops in, until the bucket is full.'],
    ['🚫', 'Empty bucket', 'You played 10 games in a row. Fine! But now you have to wait for the next coin.'],
  ],
  link: 'This is a token bucket. The size of the bucket allows a short burst, and the drip is the steady rate. Empty means 429 Too Many Requests.',
  why: 'One script with a bug, one greedy customer or one attacker can use up everything and make the service slow for all. A limit for each caller keeps it fair, protects your servers and stops people from trying a million passwords.',
  how: [
    ['Decide who you count', 'By API key or user for logged-in calls. By IP address for logins, although one office can share one address.'],
    ['Decide how you count', 'Token bucket allows bursts and is the most common. A fixed window is simplest but lets double through at the border. A sliding window is smoother.'],
    ['Count in one shared place', 'With many gateways each one sees only a part. So the count lives in Redis, where a small script reads and changes it in one step.'],
    ['Say it kindly', 'Answer 429 with Retry-After: 12, so good clients know when to come back.'],
    ['Choose what happens if Redis is down', 'Let everybody through (fail open) for a normal API. Say no (fail closed) where abuse is dangerous, such as sending SMS.'],
  ],
  example: ['The trick at the border of a fixed window', ['Limit: 100 a minute, counted per clock minute.', '10:00:59: someone sends 100. All allowed.', '10:01:00: a new minute, 100 more. All allowed.', '200 requests in 2 seconds, although the limit is 100 a minute.', 'A token bucket of 100 with 1.67 new ones a second lets 100 pass, and then about 3 more.']],
  real: [
    ['Public APIs', 'GitHub and Stripe tell you in headers how much is left.'],
    ['Login pages', '5 wrong passwords, then wait.'],
    ['Your own calls to others', 'You also need a limit so that you do not go over theirs.'],
  ],
  words: [
    ['Token bucket', 'A budget that refills at a steady speed up to a maximum.'],
    ['Burst', 'Many requests in a short moment.'],
    ['429', 'The HTTP code for "too many requests".'],
    ['Load shedding', 'Dropping less important work because the whole system is full.'],
  ],
  oops: [
    ['Keeping the counter in each server', 'With 10 servers a user gets 10 times the limit. Share the count.'],
    ['Read the count, then write it back', 'Two requests read the same number. Do it in one atomic step.'],
  ],
  quiz: [
    ['Bucket size 10, one new token a second. A user was quiet for a minute. How many can they send at once?', ['10', '60', '1'], 'The bucket never holds more than 10.'],
    ['Why is limiting only by IP risky?', ['A whole office can share one address', 'IP addresses are secret', 'It is slower'], 'And an attacker can use many addresses. Use the user or key when you have one.'],
    ['Where should the count live with several gateways?', ['In a shared store such as Redis', 'In each gateway', 'In the browser'], 'Only a shared count sees all requests of a caller.'],
  ],
  remember: ['A budget for each caller.', 'Token bucket: burst plus steady rate.', 'Shared count, atomic step, polite 429.'],
  questions: [
    ['How do several gateways share a limit?', 'Keep the count in Redis and change it with one atomic script. For very high traffic, give each gateway a small share and sync now and then.'],
    ['Fail open or fail closed?', 'If the limiter itself breaks, normal pages should stay open. Login, codes and payments should be strict, because an attacker may be the reason it broke.'],
    ['How is this different from load shedding?', 'Rate limits are about one caller. Load shedding drops less important work from everyone when the whole system is too busy.'],
  ],
  more: ['rate-limiter', 'api-gateway', 'circuit-breaker'],
});
