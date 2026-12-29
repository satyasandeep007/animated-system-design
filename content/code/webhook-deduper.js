lesson({
  id: 'webhook-deduper', title: 'Webhook deduper', line: 'The same event twice, at once, or late and out of order. Handle it once',
  idea: 'Senders retry, so every event can come more than once, at the same moment, or after a newer one. Remember finished ids, share the work of one that is still running, and ignore versions older than what you have.',
  stage: sketch({
    label: 'Webhook events arriving twice and out of order',
    map: ['sender deduper work', '. seen .'],
    boxes: { sender: ['client:Provider', 'Retries when our answer is slow.'], deduper: ['service:Deduper', 'Decides: do it, it is a repeat, or it is old.'], work: ['service:Our handler', 'Marks the order as paid.'], seen: ['cells:Seen =', 'Finished event ids, and the newest version per object.'] },
    wires: 'sender-deduper deduper-work deduper-seen',
    flows: [{ name: 'Use it', steps: [
      ['ev_2 "paid" arrives twice at once', 'The first starts the work. The second waits for it.', 'sender>deduper>work=ev_2 | sender>deduper=ev_2 again', 'work wait working'],
      ['Both get an answer', 'One did the work, the other says "duplicate".', 'work>deduper>sender=done', 'seen = ev_2 v2; work ok once'],
      ['ev_1 "created" arrives late', 'Version 1 is older than the 2 we have. Ignore it, or the order would go back to "created".', '!sender>deduper=ev_1', 'seen = ev_2 ev_1 v2'],
      ['ev_2 again an hour later', 'Already finished. Answer at once.', 'sender>deduper>sender=duplicate', 'seen = ev_2 ev_1 v2'],
    ] }],
  }),
  needs: ['Handle each event id once', 'Two copies at the same moment must not both run', 'An older version of an object never overwrites a newer one', 'A failed attempt can be retried'],
  ask: ['Does each event have a stable id and a version or time?', 'Can events of the same object arrive at the same moment?', 'How long can a retry come after the first try?', 'Is it one server or many?'],
  classes: [
    ['WebhookEvent', 'type', ['id', 'object', 'version', 'type'], [], 'id says which delivery, object and version say how new.'],
    ['Deduper', 'class', ['done: Set<id>', 'running: Map<id, Promise>', 'versions: Map<object, number>'], ['handle(event, work)'], 'Answers "done", "duplicate" or "stale".'],
  ],
  why: [
    ['Ids for repeats', 'The same id means the same event, however many times it comes.'],
    ['A shared promise for running ones', 'The second copy waits for the first and does not start the work again.'],
    ['Versions for order', 'An event older than what we have must not overwrite it.'],
    ['Only remember success', 'If the work fails, the id is not saved, so the sender\'s retry can still succeed.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I restate it: events can repeat, arrive together, or come late. Each must change our data once, and never move it backwards.'],
      ['The event', 'Each event has an id, the object it is about, and a version. I ask the interviewer to confirm the sender gives these.'],
      ['What to remember', 'Finished ids, ids that are running right now, and the newest version seen for each object.'],
      ['Repeats', 'A finished id answers "duplicate" at once. A running id waits for the same work and then says "duplicate".'],
      ['Old events and the work', 'An older version is marked stale. Otherwise run the work. Only when it succeeds do I save the id and the version.'],
      ['Try it', 'The same event twice at once, an older one late, and the first one again. The work must run once.'],
    ],
    text: `//@ 1
// Problem: handle webhook events exactly once
// The sender retries, so an event can come twice, at the same time, or after a
// newer event about the same object. Our data must change once, never backwards.

//@ 2 ts
// One delivery from the sender.
type WebhookEvent = { id: string; object: string; version: number; type: string };
//@ 2 js
// An event looks like { id, object, version, type }.
//@ 2

// Runs each event once and ignores events older than what we have.
class Deduper {
//@ 3
  private done: Set<string>;
  private running: Map<string, Promise<void>>;
  private versions: Map<string, number>;

  constructor() {
    this.done = new Set();        // finished event ids
    this.running = new Map();     // event id --> the work in progress
    this.versions = new Map();    // object --> newest version handled
  }
//@ 2

  // Answers "done", "duplicate" or "stale".
  async handle(event: WebhookEvent, work: (e: WebhookEvent) => Promise<void>): Promise<string> {
//@ 4
    if (this.done.has(event.id)) return "duplicate";

    const running = this.running.get(event.id);
    if (running) {
      await running; // the same work, started by the first copy
      return "duplicate";
    }
//@ 5

    if ((this.versions.get(event.object) ?? 0) >= event.version) {
      this.done.add(event.id);
      return "stale";
    }

    // Save the id only after the work succeeded, so a failure can be retried.
    const job = work(event)
      .then(() => {
        this.done.add(event.id);
        this.versions.set(event.object, event.version);
      })
      .finally(() => this.running.delete(event.id));

    this.running.set(event.id, job);
    await job;
    return "done";
//@ 2
  }
}
//@ 6

// Waits a number of milliseconds.
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

let worked = 0;

// Pretends to update our order. It takes a little time.
const work = async (e: WebhookEvent) => {
  await sleep(5);
  worked++;
};

const deduper = new Deduper();
const paid = { id: "ev_2", object: "pay_31", version: 2, type: "paid" };
const created = { id: "ev_1", object: "pay_31", version: 1, type: "created" };

Promise.all([deduper.handle(paid, work), deduper.handle(paid, work)])
  .then(results => console.log(results.join(" ")))
  .then(() => deduper.handle(created, work))
  .then(result => console.log("late ev_1:", result))
  .then(() => deduper.handle(paid, work))
  .then(result => console.log("ev_2 again:", result, "| work ran", worked, "time"));`, out: `done duplicate
late ev_1: stale
ev_2 again: duplicate | work ran 1 time` },
  how: [
    ['Do the work on every call', 'The second copy pays the seller again.'],
    ['Remember finished ids', 'A repeat that comes later is skipped.'],
    ['Handle copies that arrive together', 'Both check "seen?" before either has finished. Keep the running work in a map and let the second copy wait on it.'],
    ['Handle old events', 'A "created" that arrives after "paid" would move the order backwards. Compare versions per object.'],
    ['Make it survive restarts', 'In production the ids live in a database table with a unique key, written in the same transaction as the work.'],
  ],
  oops: [
    ['Saving the id before the work', 'If the work then fails, every retry is skipped and the event is lost.'],
    ['Trusting arrival order', 'Retries reorder events. Use a version or a time from the sender.'],
    ['Keeping ids only in memory with many servers', 'Each server has its own set. Use a shared table with a unique key.'],
  ],
  words: [
    ['Idempotent receiver', 'Gives the same result however many times the same event arrives.'],
    ['In-flight request', 'A request that has started but not finished.'],
    ['Out-of-order delivery', 'Events arriving in a different order than they happened.'],
    ['Inbox table', 'The database version of the "done" set, written with the work in one transaction.'],
  ],
  quiz: [
    ['Two copies of ev_2 arrive at the same moment. What stops both from running?', ['The second waits on the first one\'s running work', 'The done set', 'A longer timeout'], 'Neither is done yet, so the done set alone cannot tell.'],
    ['Why save the id only after the work succeeded?', ['So a failed attempt can be retried', 'It is faster', 'To save memory'], 'Saving first would mark a failed event as handled.'],
    ['"created" v1 arrives after "paid" v2. What happens?', ['It is stale and ignored', 'The order goes back to created', 'It throws an error'], 'An older version must not overwrite a newer one.'],
  ],
  remember: ['Ids for repeats, versions for order.', 'Share the running work, do not start it twice.', 'Remember an id only after the work succeeded.'],
  questions: [
    ['How do you check the event is really from the sender?', 'Verify the HMAC signature over the time stamp and raw body with the shared secret, before anything else, and refuse old time stamps.'],
    ['How does this work across many servers?', 'Insert the event id into an inbox table in the same transaction as the work. The unique key stops a second server, and the version check becomes part of the UPDATE.'],
    ['How long do you keep ids?', 'Longer than the sender retries, for example 7 days, then delete them. Versions per object can stay as part of the object itself.'],
    ['What should the endpoint answer?', 'Save the event and answer 200 quickly, then do slow work in the background, so the sender does not time out and retry.'],
  ],
  more: ['inbox', 'idempotency', 'webhooks'],
});
