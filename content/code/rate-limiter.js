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
    ['RateLimiter', 'interface', [], ['allow(user): Answer'], 'All that callers know.'],
    ['TokenBucketLimiter', 'class', ['size, perSecond', 'buckets: Map'], ['allow(user)'], 'Two numbers per user.'],
    ['SlidingWindowLimiter', 'class', ['limit, windowMs', 'times: Map'], ['allow(user)'], 'Exact, but keeps a time for every call.'],
  ],
  why: [
    ['Fill up when asked', 'A timer for every user would be a million timers. Working it out on each call needs none.'],
    ['Clock from outside', 'A test can move two seconds ahead without waiting.'],
    ['An answer, not only yes or no', 'retryAfter lets a good client wait the right time.'],
  ],
  code: { text: `type Answer = { ok: boolean; retryAfterMs: number };
interface RateLimiter { allow(user: string): Answer; }

class TokenBucketLimiter implements RateLimiter {
  private buckets = new Map<string, { tokens: number; at: number }>();
  constructor(private size: number, private perSecond: number, private now: () => number) {}

  allow(user: string): Answer {
    const now = this.now();
    const b = this.buckets.get(user) ?? { tokens: this.size, at: now };
    b.tokens = Math.min(this.size, b.tokens + (now - b.at) / 1000 * this.perSecond);
    b.at = now;
    this.buckets.set(user, b);
    if (b.tokens >= 1) { b.tokens -= 1; return { ok: true, retryAfterMs: 0 }; }
    return { ok: false, retryAfterMs: Math.ceil((1 - b.tokens) / this.perSecond * 1000) };
  }
}

class SlidingWindowLimiter implements RateLimiter {
  private times = new Map<string, number[]>();
  constructor(private limit: number, private windowMs: number, private now: () => number) {}

  allow(user: string): Answer {
    const now = this.now();
    const recent = (this.times.get(user) ?? []).filter(t => t > now - this.windowMs);
    const ok = recent.length < this.limit;
    if (ok) recent.push(now);
    this.times.set(user, recent);
    return { ok, retryAfterMs: ok ? 0 : recent[0] + this.windowMs - now };
  }
}

let ms = 0;
const show = (name: string, l: RateLimiter) => {
  ms = 0;
  const first = [1, 2, 3, 4].map(() => l.allow('bot'));
  ms = 2000;
  const later = [1, 2, 3].map(() => l.allow('bot').ok ? 'ok' : 'no');
  console.log(name, first.map(a => a.ok ? 'ok' : 'no').join(' '), '| wait', first[3].retryAfterMs, '| 2 s later', later.join(' '));
};
show('bucket', new TokenBucketLimiter(3, 1, () => ms));
show('window', new SlidingWindowLimiter(3, 3000, () => ms));`, out: `bucket ok ok ok no | wait 1000 | 2 s later ok ok no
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
