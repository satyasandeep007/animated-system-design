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
    ['RateLimiter', 'interface', [], ['allow(user): RateLimitResult'], 'All that callers know.'],
    ['TokenBucketLimiter', 'class', ['size, perSecond', 'buckets: Map'], ['allow(user)'], 'Two numbers per user.'],
    ['SlidingWindowLimiter', 'class', ['limit, windowMs', 'times: Map'], ['allow(user)'], 'Exact, but keeps a time for every call.'],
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

//@ 2
type RateLimitResult = { ok: boolean; retryAfterMs: number };

// The program knows only this. How we count can change.
interface RateLimiter { allow(user: string): RateLimitResult; }

//@ 1-1
class Limiter {

}
//@ 3
// Tokens drip in all the time, and each request takes one. A short rush is fine.
class TokenBucketLimiter implements RateLimiter {
  private buckets = new Map<string, { tokens: number; at: number }>();
  constructor(private size: number, private perSecond: number, private now: () => number) {}

  // Fill the bucket for the time that has passed, then try to take a token.
//@ 4
  allow(user: string): RateLimitResult {
    const now = this.now();
    const b = this.buckets.get(user) ?? { tokens: this.size, at: now }; // a new user starts full
    b.tokens = Math.min(this.size, b.tokens + (now - b.at) / 1000 * this.perSecond);
    b.at = now;
    this.buckets.set(user, b);
//@ 5

    if (b.tokens >= 1) {
      b.tokens -= 1;
      return { ok: true, retryAfterMs: 0 };
    }
    return { ok: false, retryAfterMs: Math.ceil((1 - b.tokens) / this.perSecond * 1000) };
//@ 4
  }
//@ 3
}
//@ 6

// Count the requests of the last few seconds. Exact, but it keeps every time.
class SlidingWindowLimiter implements RateLimiter {
  private times = new Map<string, number[]>();
  constructor(private limit: number, private windowMs: number, private now: () => number) {}

  // Forget old times, then count what is left.
  allow(user: string): RateLimitResult {
    const now = this.now();
    const recent = (this.times.get(user) ?? []).filter(t => t > now - this.windowMs);
    const ok = recent.length < this.limit;
    if (ok) recent.push(now);
    this.times.set(user, recent);
    // Over the limit: wait until the oldest request is out of the window.
    return { ok, retryAfterMs: ok ? 0 : recent[0] + this.windowMs - now };
  }
}
//@ 7

let ms = 0;
// Four requests at once, then three more after 2 seconds.
const show = (name: string, l: RateLimiter) => {
  ms = 0;
  const first = [1, 2, 3, 4].map(() => l.allow('bot'));
  ms = 2000;
  const later = [1, 2, 3].map(() => l.allow('bot').ok ? 'ok' : 'no');
  const words = first.map(a => a.ok ? 'ok' : 'no').join(' ');
  console.log(name, words, '| wait', first[3].retryAfterMs, '| 2 s later', later.join(' '));
};
show('bucket', new TokenBucketLimiter(3, 1, () => ms));      // two new tokens after 2 seconds
show('window', new SlidingWindowLimiter(3, 3000, () => ms)); // all three are still in the window`, out: `bucket ok ok ok no | wait 1000 | 2 s later ok ok no
window ok ok ok no | wait 3000 | 2 s later no no no` },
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
