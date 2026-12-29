lesson({
  id: 'rate-limiter', title: 'Rate limiter class', line: 'One interface, two ways to count',
  idea: 'The caller asks allow(user). How you count is hidden behind that question, so you can change it later.',
  stage: sketch({
    label: 'A limiter with one bucket for each user',
    map: ['asha . a', '. limiter clock', 'bot . b'],
    tall: ['asha . bot', '. limiter clock', 'a . b'],
    boxes: { asha: 'client:Asha', bot: 'client:Bot', limiter: ['service:RateLimiter', 'Finds the bucket of the caller, or makes one.'], clock: 'state:Clock', a: ['cells:Asha = *1 *1 *1', 'Three tokens at most, one new one each second.'], b: ['cells:Bot = *1 *1 *1', 'Its own bucket. Nobody else suffers.'] },
    wires: 'asha-limiter bot-limiter limiter-clock limiter-a limiter-b',
    flows: [{ name: 'Per user', steps: [
      ['The bot sends 3 at once', 'All pass. Its bucket is empty.', 'bot>limiter>b=3 calls', 'b = _ _ _; bot ok 3 passed'],
      ['And 100 more', 'All refused, at almost no cost.', '!bot>limiter=100 calls', 'bot bad 429'],
      ['Asha is not affected', 'She has her own bucket.', 'asha>limiter>a=1 call', 'a = *1 *1 _; asha ok passed'],
      ['Two seconds pass', 'Nothing runs in the background. The next call works out how many tokens have arrived since the last one.', 'limiter>clock=time?', 'clock ok + 2 s'],
      ['The bot may send 2', 'min(3, 0 + 2 x 1) = 2 tokens.', 'bot>limiter>b=1 call', 'b = *1 _ _; bot ok passed; a = *1 *1 *1'],
    ] }],
  }),
  needs: ['allow(user) answers yes or no', 'A limit per user', 'Bursts up to a set size', 'Little memory, also with a million users', 'Tell the caller how long to wait'],
  ask: ['Is a short burst fine, or must it be smooth?', 'One server or many?', 'Different limits for different plans?', 'What should happen if the limiter itself fails?'],
  classes: [
    ['RateLimiter', 'interface', [], ['allow(userId): RateLimitResult'], 'All that callers know.'],
    ['TokenBucketLimiter', 'class', ['size, perSecond', 'buckets: Map'], ['allow(userId)'], 'Two numbers per user.'],
    ['SlidingWindowLimiter', 'class', ['limit, windowMs', 'requests: Map'], ['allow(userId)'], 'Exact, but keeps a time for every call.'],
  ],
  why: [
    ['Fill up when asked', 'A timer for every user would be a million timers. Working it out on each call needs none.'],
    ['Clock from outside', 'A test can move two seconds ahead without waiting.'],
    ['An answer, not only yes or no', 'retryAfter lets a good client wait the right time.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I ask what should happen when someone is over the limit. We agree: say no, and say how long to wait.'],
      ['One question, many ways', 'The rest of the program only asks "may this user go on?". There are several ways to count, so I start with an interface.'],
      ['Idea one: a bucket of tokens', 'Each request takes a token. New ones drip in all the time. So a short rush is fine, but not a long one.'],
      ['Fill it when someone asks', 'No timer is needed. I look how much time has passed and add that many tokens.'],
      ['Yes or no', 'A token is there: take it. If not, I work out how long it takes until the next one is full.'],
      ['Idea two: a sliding window', 'Remember the times of the last requests and count them. It is exact, but it needs more memory.'],
      ['Try both', 'The same four requests, and three more after 2 seconds. The two ways give different answers, and I can explain why.'],
    ],
    text: `//@ 1
// Problem: a rate limiter
// Each user may send only so many requests. Over the limit, say no and how long to
// wait.

//@ 2 ts
type RateLimitResult = { ok: boolean; retryAfterMs: number };

// The program knows only this. How we count can change.
interface RateLimiter {
  allow(userId: string): RateLimitResult;
}

//@ 2 js
// Every limiter has one method: allow(userId). It returns { ok, retryAfterMs }.
// The program knows only this. How we count can change.

//@ 1-1
class RateLimiter {

}
//@ 3
// Tokens drip in all the time, and each request takes one. A short rush is fine.
class TokenBucketLimiter implements RateLimiter {
  private size: number;
  private perSecond: number;
  private clock: () => number;
  private buckets: Map<string, { tokens: number; lastRefill: number }>;

  constructor(size: number, perSecond: number, clock: () => number) {
    this.size = size;
    this.perSecond = perSecond;
    this.clock = clock;
    this.buckets = new Map();
  }

  // Fill the bucket for the time that has passed, then try to take a token.
//@ 4
  allow(userId: string) {
    const bucket = this.refill(userId);
//@ 5

    if (bucket.tokens >= 1) {
      bucket.tokens--;
      return { ok: true, retryAfterMs: 0 };
    }

    const missing = 1 - bucket.tokens;
    return { ok: false, retryAfterMs: Math.ceil((missing / this.perSecond) * 1000) };
//@ 4
  }

  // No timer: look how much time has passed and add that many tokens.
  private refill(userId: string) {
    const now = this.clock();

    if (!this.buckets.has(userId)) {
      this.buckets.set(userId, { tokens: this.size, lastRefill: now }); // a new user starts full
    }

    const bucket = this.buckets.get(userId)!;
    const seconds = (now - bucket.lastRefill) / 1000;

    bucket.tokens = Math.min(this.size, bucket.tokens + seconds * this.perSecond);
    bucket.lastRefill = now;
    return bucket;
  }
//@ 3
}
//@ 6

// Count the requests of the last few seconds. Exact, but it keeps every time.
class SlidingWindowLimiter implements RateLimiter {
  private limit: number;
  private windowMs: number;
  private clock: () => number;
  private requests: Map<string, number[]>;

  constructor(limit: number, windowMs: number, clock: () => number) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.clock = clock;
    this.requests = new Map();
  }

  // Forget old times, then count what is left.
  allow(userId: string) {
    const now = this.clock();
    const times = this.requests.get(userId) || [];
    const recent = times.filter(time => time > now - this.windowMs);
    this.requests.set(userId, recent);

    if (recent.length >= this.limit) {
      // Wait until the oldest request is out of the window
      return { ok: false, retryAfterMs: recent[0] + this.windowMs - now };
    }

    recent.push(now);
    return { ok: true, retryAfterMs: 0 };
  }
}
//@ 7

let now = 0;

// Four requests at once, then three more after 2 seconds.
const test = (name: string, limiter: RateLimiter) => {
  now = 0;
  for (let i = 1; i <= 4; i++) {
    const { ok, retryAfterMs } = limiter.allow("bot");
    console.log(name, i, ok ? "ok" : \`wait \${retryAfterMs} ms\`);
  }

  now = 2000;
  const later = [1, 2, 3].map(() => (limiter.allow("bot").ok ? "ok" : "no"));
  console.log(name, "after 2 s:", later.join(" "));
};

test("bucket", new TokenBucketLimiter(3, 1, () => now));      // two new tokens after 2 seconds
test("window", new SlidingWindowLimiter(3, 3000, () => now)); // all three are still in the window`, out: `bucket 1 ok
bucket 2 ok
bucket 3 ok
bucket 4 wait 1000 ms
bucket after 2 s: ok ok no
window 1 ok
window 2 ok
window 3 ok
window 4 wait 3000 ms
window after 2 s: no no no` },
  how: [
    ['Agree on the one method', 'allow(user) returns { ok, retryAfter }. That is all the rest of the program sees.'],
    ['Choose a way to count', 'Token bucket: two numbers per user, allows bursts. Sliding window: exact, but remembers each call. Say why you pick one.'],
    ['Fill up without a timer', 'Remember when you last looked. On the next call: tokens = min(size, tokens + seconds passed x speed).'],
    ['Decide', 'At least one token? Take it and say yes. If not, retryAfter = missing part / speed.'],
    ['Grow up', 'Several servers: put the two numbers in Redis and change them in one Lua script. Remove users that have been quiet for a long time.'],
  ],
  oops: [
    ['A timer that fills all buckets each second', 'A million users mean a million updates a second for nothing. Work it out when someone calls.'],
    ['Date.now() deep in the code', 'Hand in a clock, or your tests have to wait for real.'],
    ['A map that only grows', 'A bucket that is full again can be thrown away. A new one is the same.'],
  ],
  words: [
    ['Token bucket', 'Tokens drip in, each request takes one. Allows short bursts.'],
    ['Leaky bucket', 'Requests leave at an even speed. Smooths out bursts.'],
    ['Fixed window', 'Count for each full minute. Simple, but lets through double at the edge.'],
    ['Sliding window log', 'Remember the time of each request. This is the second one we wrote.'],
    ['Retry-After', 'The HTTP header that says how long to wait. It goes with status 429.'],
  ],
  quiz: [
    ['Size 5, 1 token a second. The bucket is empty, and 3 seconds pass. How many calls may come through at once?', ['3', '5', '1'], 'Three tokens have come in since then.'],
    ['Which way of counting needs most memory?', ['The sliding window with all times', 'The token bucket', 'The fixed window'], 'It keeps one time for each call.'],
    ['Why hide it behind an interface?', ['So the way of counting can change', 'To make it faster', 'Because Redis needs it'], 'Memory today, Redis tomorrow, and callers do not notice.'],
  ],
  remember: ['Two numbers per user are enough.', 'Work out the refill when asked.', 'Hand in the clock.'],
  questions: [
    ['The map grows for ever. What do you do?', 'A full bucket carries no information, so delete buckets that would be full by now. In Redis, an expiry on the key does this.'],
    ['How do you make it work across servers?', 'Keep the two numbers in Redis and run the same steps in one Lua script, so they cannot be interrupted.'],
    ['How do you support plans?', 'Pass a function that gives the size and rate for a user. The limiter does not need to know what a plan is.'],
  ],
  more: ['rate-limiting', 'strategy', 'dependency-inversion'],
});
