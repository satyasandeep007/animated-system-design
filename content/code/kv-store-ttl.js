lesson({
  id: 'kv-store-ttl', title: 'Key-value store with expiry', line: 'Keep each value for a set time, and never hand out an old one',
  idea: 'A map holds the value and the moment it expires. Check that moment on every read, and sweep now and then so keys nobody reads again do not fill memory.',
  stage: sketch({
    label: 'A key-value store where each key has a time to live',
    map: ['code store items', '. clock gone'],
    boxes: { code: 'client:Your code', store: ['service:TTLStore', 'set, get, delete, sweep.'], items: ['cells:Items =', 'Key with its value and the moment it expires.'], clock: ['state:Clock', 'Passed in, so tests can move time.'], gone: ['cells:Removed =', 'Keys that ran out.'] },
    wires: 'code-store store-items store-clock items-gone',
    flows: [{ name: 'Use it', steps: [
      ['set a for 100 ms, b for 300 ms', 'Each key remembers when it expires.', 'code>store>items=a, b', 'items = a b; clock - t=0'],
      ['get a at t=50', 'Still fresh.', 'code>store>items=a?', 'items = *a b; clock - t=50'],
      ['get a at t=150', 'Too old. Remove it and answer "not found".', '!code>store>items=a?', 'items = b; gone = !a; clock - t=150'],
      ['sweep at t=400', 'b is old too, but nobody asked. The sweep removes it.', 'store>items=sweep', 'items = ; gone = a !b; clock - t=400'],
    ] }],
  }),
  needs: ['set(key, value, ttlMs) keeps the value for ttlMs milliseconds', 'get(key) returns the value only while it is fresh', 'delete(key)', 'Expired keys do not stay in memory for ever'],
  ask: ['Is there a default time to live, or can it be forever?', 'Does a get make the key live longer?', 'Is there also a limit on the number of keys?', 'Will several threads use it?'],
  classes: [
    ['TTLStore', 'class', ['items: Map<key, Entry>', 'now: () => number'], ['set(key, value, ttlMs)', 'get(key)', 'delete(key)', 'sweep()'], 'The clock comes from outside, so tests never wait.'],
    ['Entry', 'object', ['value', 'expiresAt'], [], 'expiresAt is a moment in milliseconds. Infinity means it never expires.'],
  ],
  why: [
    ['Expiry time, not a timer per key', 'A million timers cost memory. A number per key and a check on read cost almost nothing.'],
    ['Check on read', 'Even if the sweep is late, nobody ever gets an expired value.'],
    ['Sweep as well', 'Keys that are never read again would stay for ever without it.'],
    ['Clock passed in', 'A test moves time forward by itself instead of sleeping.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I repeat the task as comments: a map with values that expire. The two traps are returning an old value, and memory that only grows.'],
      ['Plan with an example', 'I walk through a few calls with times. A read after the expiry must say "not found" and remove the key.'],
      ['Store value and expiry', 'One Map from key to value and expiry moment. I pass the clock in, because a test cannot wait for real seconds.'],
      ['set and get', 'set works out when the key expires. get checks that moment. If it has passed, the key is removed and get says undefined.'],
      ['delete and sweep', 'delete is one line. sweep walks over all keys and drops the old ones. In real code a timer calls it every few seconds.'],
      ['Try it', 'A fake clock that I move by hand. I say what I expect at each time before I print it.'],
    ],
    text: `//@ 1
// Problem: a key-value store where each key expires after a given time
// get must never return an expired value, and expired keys must not fill memory.

//@ 2
// set("a", 1, 100) at t=0
// get("a") at t=50   --> 1
// get("a") at t=150  --> undefined, and "a" is removed
// sweep() at t=400   --> removes keys nobody read again

// Keeps values with the moment they expire. The clock comes from outside.
//@ 1 js
class TTLStore {
//@ 1 ts
class TTLStore<V> {
//@ 1-1

//@ 3
  private items: Map<string, { value: V; expiresAt: number }>;
  private now: () => number;

  constructor(now: () => number) {
    this.items = new Map();
    this.now = now;
  }
//@ 4

  // Save a value. Without a ttl it never expires.
  set(key: string, value: V, ttlMs = Infinity) {
    this.items.set(key, { value, expiresAt: this.now() + ttlMs });
  }

  // Read a value, but only while it is fresh. An old one is removed on the way.
  get(key: string): V | undefined {
    const item = this.items.get(key);
    if (!item) return undefined;

    if (item.expiresAt <= this.now()) {
      this.items.delete(key);
      return undefined;
    }
    return item.value;
  }
//@ 5

  // Remove a key now.
  delete(key: string) {
    return this.items.delete(key);
  }

  // Drop every expired key. A timer would call this every few seconds.
  sweep() {
    const now = this.now();
    for (const [key, item] of this.items) {
      if (item.expiresAt <= now) this.items.delete(key);
    }
  }

  // Only for looking: how many keys are kept right now.
  size() {
    return this.items.size;
  }
//@ 1
}
//@ 6

let time = 0;
const store = new TTLStore<number>(() => time);

store.set("a", 1, 100);
store.set("b", 2, 300);
store.set("c", 3);

time = 50;
console.log(store.get("a"), store.size());
time = 150;
console.log(store.get("a"), store.size());
time = 400;
store.sweep();
console.log(store.get("b"), store.get("c"), store.size());`, out: `1 3
undefined 2
undefined 3 1` },
  how: [
    ['Start with a plain Map', 'set and get work, but nothing ever expires.'],
    ['Save when each key expires', 'Not how long it lives, but the moment it ends. Then one comparison says if it is fresh.'],
    ['Check on read', 'get compares with the clock and removes old keys. Correct even if nothing else runs.'],
    ['Add a sweep', 'Old keys nobody reads would stay for ever. A sweep every few seconds removes them.'],
    ['Make time testable', 'Pass the clock in. The test sets time = 150 instead of sleeping.'],
  ],
  oops: [
    ['A setTimeout per key', 'A million timers and no way to change a ttl cheaply. Store the expiry moment instead.'],
    ['Only a sweep, no check on read', 'Between two sweeps, old values are handed out.'],
    ['Saving the ttl instead of the expiry moment', 'Then every read must also know when the key was set.'],
  ],
  words: [
    ['TTL', 'Time to live: how long a value may be kept.'],
    ['Lazy expiry', 'Removing an old key only when someone reads it.'],
    ['Active expiry', 'A background sweep that removes old keys nobody reads.'],
    ['Injected clock', 'Passing the time source in, so tests can control it.'],
  ],
  quiz: [
    ['A key expired, but the sweep has not run yet. What does get return?', ['undefined', 'The old value', 'An error'], 'get checks the expiry itself.'],
    ['Why pass the clock into the constructor?', ['So tests can move time without waiting', 'It is faster', 'Date.now is wrong'], 'A fake clock makes the test instant and exact.'],
    ['Why is a sweep needed at all?', ['Keys nobody reads again would stay in memory', 'get is too slow', 'To refresh values'], 'Lazy expiry only works for keys that are read.'],
  ],
  remember: ['Store the expiry moment, not the ttl.', 'Check on read, sweep in the background.', 'Pass the clock in.'],
  questions: [
    ['How does Redis do this?', 'Both ways at once: it checks a key when it is read, and several times a second it tests a random sample of keys with an expiry and removes old ones.'],
    ['How would you add a size limit?', 'Combine with an LRU: a Map in use order, and when full, drop expired keys first, then the least recently used.'],
    ['How would you make get extend the life of a key?', 'Store the ttl as well, and on every successful get set expiresAt to now plus ttl. That is a sliding expiry, as for login sessions.'],
    ['What changes with many threads?', 'A lock around each method, or a concurrent map, because get may delete. The sweep should lock in small pieces so it never blocks for long.'],
  ],
  more: ['lru-cache', 'caching', 'rate-limiter'],
});
