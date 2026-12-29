lesson({
  id: 'webhooks', title: 'Webhook delivery', line: 'Tell thousands of customer servers what happened, even when theirs are down',
  idea: 'You cannot make someone else\'s server answer. You can save every event, retry it with growing pauses, sign it, and never let one slow customer hold up the rest.',
  problem: 'One slow customer blocks everyone',
  facts: [['3 days', 'of retries with growing pauses before an event goes to the dead letter list'], ['1 queue', 'per customer endpoint, so a slow one only slows itself'], ['1 signature', 'on every message, so the customer knows it is really from us']],
  needs: [['Must have', 'Deliver events', 'Order paid, refund done, and so on, to the URL the customer gave.'], ['Must have', 'Retry', 'Their server is down for an hour. Nothing is lost.'], ['Must have', 'Signed', 'They can check that we sent it.'], ['Must have', 'Logs and replay', 'They can see every try and ask for a resend.'], ['Later', 'Filters', 'Only the event types they want.'], ['Not now', 'Exact order for all events', 'Order per object is enough.']],
  targets: [['Fresh', '99% delivered within 10 seconds when their server is up', 'They act on it, for example ship the parcel'], ['Safe', 'No accepted event is lost', 'A missed "paid" means a missed order'], ['Fair', 'One bad endpoint never slows the others', 'Thousands of customers share the system'], ['Honest', 'Every try is logged', 'Support must answer "did you send it?"']],
  size: { users: 1, writes: 50, reads: 1.5, size: 2, unit: 'KB', write: 'Events', read: 'Delivery tries', writeSays: 'Spiky. A sale on one big customer can be most of it.', readSays: 'Retries add up when a big customer is down.' },
  system: sketch({
    label: 'Architecture of a webhook delivery platform. Press a box to read what it does.',
    map: ['source events fan queues', 'subs store sched workers', '. dead logs customer'],
    tall: ['source subs .', 'events fan store', 'queues sched workers', 'dead logs customer'],
    boxes: {
      source: ['client:Our services', 'Say "payment 31 succeeded" once, through their outbox.'], events: ['queue:Event log', 'Kafka. Every event, kept for days.'], subs: ['store:Endpoints', 'Which customer wants which events, at which URL, with which secret.'],
      fan: ['service:Fan-out', 'Turns one event into one delivery per endpoint that wants it.'], store: ['store:Deliveries', 'One row per event and endpoint: tries, next try, last answer.'], queues: ['queue:Per endpoint', 'One small lane for each endpoint.'],
      sched: ['service:Scheduler', 'Picks deliveries whose next try is due.'], workers: ['service:Senders', 'Sign, POST, wait at most 10 seconds.'], customer: ['client:Customer server', 'Not ours. Fast, slow or down.'],
      dead: ['store:Dead letters', 'Gave up after 3 days. The customer can replay them.'], logs: ['store:Attempt log', 'Every try with its answer, for support and the customer.'],
    },
    wires: 'source-events events-fan fan-subs fan-store store-sched sched-queues queues-workers workers-customer ?workers-logs ?sched-dead',
    flows: [
      { name: 'Deliver', steps: [
        ['Payment 31 succeeded', 'Our payment service writes the event once.', 'source>events=paid', 'events ok saved'],
        ['Who wants it?', 'Two customers listen to payment events.', 'events>fan>subs>fan=endpoints?', 'subs ok 2 endpoints'],
        ['One delivery per endpoint', 'Each has its own row and its own lane.', 'fan>store=2 deliveries', 'store ok due now'],
        ['Sign and send', 'A signature with a time stamp and the endpoint secret.', 'store>sched>queues>workers>customer=POST ev_9', 'customer ok 200'],
        ['Log it', 'Done after one try.', 'workers>logs=200 in 80 ms', 'logs ok'],
      ] },
      { name: 'Their server is down', steps: [
        ['The POST fails', 'A 503, or no answer in 10 seconds.', '!workers>customer=POST ev_9', 'customer down; workers bad 503'],
        ['Try again later', 'After 1 minute, then 5, 30, 2 hours and so on, each with a bit of chance added.', 'workers>store=next try in 1 min', 'store wait try 2'],
        ['It comes back', 'The next try works. The customer may now get events a bit out of order.', 'sched>queues>workers>customer=POST ev_9', 'customer ok 200; logs ok try 3'],
      ] },
      { name: 'Give up and replay', steps: [
        ['Three days of failures', 'The URL was wrong. Move the event to the dead letter list.', 'sched>dead=ev_9', 'dead wait 1 event'],
        ['Tell the customer', 'An email and a red mark in their dashboard. After many failures, pause the endpoint.', '', 'subs wait paused'],
        ['They fix the URL and press replay', 'The dead events go out again, signed as before, with the same event id.', 'dead>queues>workers>customer=replay', 'customer ok 200; dead -'],
      ] },
    ],
    faults: [
      { name: 'One customer is very slow', steps: [
        ['Every call takes 10 seconds', 'Without care, it would fill every sender.', '~workers>customer=slow', 'customer wait 10 s each'],
        ['A limit per endpoint', 'At most a few calls at once for one endpoint. Its lane waits, others go on.', '', 'queues wait 1 lane full; workers ok others fine'],
      ] },
      { name: 'Our senders crash', steps: [
        ['A sender dies after the POST', 'Before it could save "done".', '!workers>store=crash', 'workers down'],
        ['The delivery is sent again', 'The customer gets it twice. The event id lets them ignore the copy.', 'sched>queues>workers>customer=POST ev_9 again', 'customer ok dedupe by id'],
      ] },
    ],
  }),
  board: {
    load: 'About 50 million events a day, 3,000 a second at the busiest time. Retries can double that when a big customer is down.',
    map: [
      'source events fan subs subs',
      'outbox events fan store sched',
      'note1 lanes workers sign customer',
      'dead replay logs alerts note2',
    ],
    zones: { 'Not ours': ['rose', 'customer'], 'Giving up': ['violet', 'dead replay'] },
    boxes: {
      source: ['client:Our services', 'Payments, refunds', 'Write events through an outbox'], outbox: ['store:Outbox', 'Same transaction', 'No event lost at the source'], events: ['queue:Event log', 'Kafka, by object', 'Kept for 7 days, so a fan-out bug can be replayed.'],
      fan: ['service:Fan-out', 'One per endpoint', 'Reads each event, finds the endpoints that want it, and writes one delivery row for each.'], subs: ['store:Endpoints', 'URL, event types, secret', 'Paused after many failures'], store: ['store:Deliveries', 'PostgreSQL', 'Next try, tries, status'],
      sched: ['service:Scheduler', 'Due deliveries', 'SKIP LOCKED, in batches'], lanes: ['queue:Lanes', 'One per endpoint', 'A cap on calls at once'], workers: ['service:Senders', 'POST, 10 s timeout', 'Never follow redirects'], sign: ['state:Signature', 'HMAC SHA-256', 'Over time stamp and body'],
      customer: ['client:Customer server', 'Their code', 'Fast, slow or down'], dead: ['store:Dead letters', 'After 3 days', 'Kept for 30 days'], replay: ['service:Replay', 'Customer button', 'Same event id'], logs: ['store:Attempt log', 'Every try', 'Status, time, answer'], alerts: ['service:Alerts', 'To the customer', 'Email after failures'],
    },
    notes: { note1: ['At least once', 'A crash after the POST sends it again. The event id lets customers drop copies.'], note2: ['Growing pauses', '1 min, 5, 30, 2 h, 6 h, then every 12 h for 3 days. Chance added.'] },
    lines: ['source>outbox=event', 'outbox>events=paid', 'events>fan=read', 'fan>subs=who?', 'fan>store=deliveries', 'store>sched=due', 'sched>lanes=enqueue', 'lanes>workers=next', 'workers>sign=sign', 'workers>customer=POST', '.workers>logs=answer', '.sched>dead=give up', 'replay>lanes=again', '.logs>alerts=failing'],
    draw: [
      ['Save the event once', 'Our services write events through an outbox into a log. Nothing a customer does can lose them.', 'source outbox events'],
      ['One delivery per endpoint', 'Fan-out finds who wants each event and writes one delivery row each. From here every endpoint is on its own.', 'fan subs store'],
      ['Send, fairly', 'The scheduler picks due rows. Each endpoint has its own lane with a cap on calls at once, so a slow customer slows only itself. Every message is signed.', 'sched lanes workers sign customer note1'],
      ['Retry, then give up', 'Pauses grow with chance added, for about three days. Then the event goes to dead letters, and the customer can replay it.', 'dead replay note2'],
      ['Show every try', 'Each try is logged with its answer, and the customer hears about failures before their own users do.', 'logs alerts'],
    ],
  },
  ideas: [['Save first, send later', 'The event is safe in our log before any network call. Delivery is a job, not part of the request.'], ['A lane per endpoint', 'A cap on calls at once for each endpoint stops one slow server from using all senders.'], ['At least once, with an id', 'Exactly once is not possible over the network. Send an event id so customers can drop copies.'], ['Signed and timed', 'An HMAC over the time stamp and body. Customers refuse old or unsigned messages.']],
  hard: sketch({
    label: 'One shared queue and a customer whose server hangs',
    map: ['queue senders fast', '. . slow'],
    tall: ['queue senders', 'fast slow'],
    boxes: { queue: ['queue:Deliveries', 'Events for every customer.'], senders: ['service:10 senders', 'Each sends one message at a time.'], fast: ['client:Customer A', 'Answers in 50 ms.'], slow: ['client:Customer B', 'Hangs for 30 seconds.'] },
    wires: 'queue-senders senders-fast senders-slow',
    flows: [
      { name: 'One shared line', steps: [
        ['Customer B starts hanging', 'Each call waits 30 seconds.', '~senders>slow=POST', 'slow wait hangs'],
        ['B\'s events fill every sender', 'B has many events in the line, so soon all 10 senders wait on B.', '~queue>senders>slow=more of B', 'senders bad 10 busy on B'],
        ['A waits for nothing', 'Customer A is fast, but its events sit behind B\'s.', '!queue>senders=A waits', 'fast bad 5 min late'],
      ] },
      { name: 'A lane per customer', steps: [
        ['Each endpoint gets a cap', 'At most 2 calls at once for B.', 'senders>slow=2 at most', 'slow wait 2 waiting'],
        ['The others go on', '8 senders keep working on everyone else.', 'queue>senders>fast=POST', 'fast ok 50 ms'],
        ['B catches up later', 'Its own lane grows, and its own retries take the pauses.', '', 'slow wait own lane; senders ok fair'],
      ] },
    ],
  }),
  options: [['A lane and a cap per endpoint', 'Fair, one slow customer hurts only itself', 'Many small lanes to manage', 'Always, with many customers'], ['One shared queue', 'Simple', 'One slow customer delays everyone', 'Only a few trusted endpoints'], ['Shorter timeouts only', 'Quick to do', 'Slow but healthy servers fail', 'As well as lanes, not instead']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/endpoints', title: 'Add an endpoint', why: 'A customer tells us where to send which events.', via: ['API', 'Endpoints'], ask: `{
  "url": "https://shop.example/hooks",
  "events": ["payment.succeeded", "refund.done"]
}`, get: `201 Created
{ "id": "we_5", "secret": "whsec_shown_once" }`, rules: ['Only https, and never an address inside our own network.', 'The secret is shown once. Rotating it keeps the old one valid for a day.'] },
    { verb: 'POST', path: 'customer URL', title: 'What we send', why: 'The message the customer receives.', via: ['Senders', 'Customer server'], ask: `Webhook-Id: ev_9
Webhook-Timestamp: 1767000000
Webhook-Signature: v1=5f2b...

{ "type": "payment.succeeded", "data": { "id": "pay_31" } }`, get: '200 OK', rules: ['Any 2xx within 10 seconds counts as delivered.', 'Customers should save the event and answer at once, then do the work.', 'Redirects are not followed.'] },
    { verb: 'GET', path: '/v1/endpoints/{id}/attempts', title: 'Delivery log', why: 'The customer sees every try and its answer.', via: ['API', 'Attempt log'], ask: 'GET /v1/endpoints/we_5/attempts?status=failed', get: `200 OK
{ "items": [{ "event": "ev_9", "try": 2, "status": 503, "at": "..." }] }`, rules: ['Kept for 30 days.'] },
    { verb: 'POST', path: '/v1/events/{id}/replay', title: 'Replay', why: 'Send an event again after the customer fixed their side.', via: ['API', 'Replay', 'Lanes'], ask: 'POST /v1/events/ev_9/replay', get: `202 Accepted
{ "delivery": "dl_77", "status": "queued" }`, rules: ['Same event id, so their dedupe still works.', 'Limited per customer, so a replay of a million events cannot swamp the system.'] },
  ],
  tables: [
    { name: 'endpoints', cols: [['id', 'bigint', 'PK'], ['customer_id', 'bigint'], ['url', 'text'], ['events', 'text[]'], ['secret', 'text'], ['status', 'text']], note: 'status: active, paused. The secret is stored encrypted.' },
    { name: 'deliveries', cols: [['id', 'bigint', 'PK'], ['event_id', 'text'], ['endpoint_id', 'bigint', 'endpoints'], ['tries', 'int'], ['next_at', 'timestamp'], ['status', 'text']], note: 'Unique on event_id and endpoint_id. Index on status and next_at for the scheduler.' },
    { name: 'attempts', cols: [['id', 'bigint', 'PK'], ['delivery_id', 'bigint', 'deliveries'], ['status_code', 'int'], ['ms', 'int'], ['at', 'timestamp']], note: 'Partitioned by day and dropped after 30 days.' },
  ],
  stores: [['Kafka', 'Every event', 'Replay after a fan-out bug, and many readers'], ['PostgreSQL', 'Endpoints, deliveries', 'SKIP LOCKED to share due rows between schedulers'], ['A store partitioned by day', 'Attempt log', 'Cheap to drop old days']],
  pitch: 'Our services write events through an outbox into Kafka. A fan-out job turns each event into one delivery row per endpoint. A scheduler picks due rows, and each endpoint has its own lane with a cap on calls at once, so one slow customer never blocks the rest. Messages are signed with an HMAC over the time stamp and body. Failures retry with growing pauses and some chance for about three days, then go to dead letters the customer can replay. Delivery is at least once, with an event id for dedupe.',
  tradeoffs: [['At least once with an event id', 'Trying for exactly once', 'Customers must drop copies'], ['A lane per endpoint', 'One shared queue', 'More moving parts'], ['Order per object only', 'Global order', 'Events of different objects can arrive out of order'], ['Pause failing endpoints', 'Retry for ever', 'Customers must notice and press resume']],
  how: [
    ['Call them inside the request', 'POST to the customer while our payment request waits. Their slow server makes our checkout slow.'],
    ['Save, then send', 'Write the event first and send from a worker. Our request no longer depends on them.'],
    ['Retry with growing pauses', 'Their server is down for an hour. Pauses grow, with chance added, so thousands of retries do not land at the same second.'],
    ['One customer blocks the rest', 'Give each endpoint its own lane and a cap on calls at once.'],
    ['Prove it is us', 'Sign each message with a secret and a time stamp. Customers refuse old or unsigned ones.'],
    ['Give up nicely', 'After three days, dead letters, an email, a paused endpoint and a replay button.'],
  ],
  oops: [
    ['Sending the webhook inside the user\'s request', 'Their server becomes part of your checkout. Save the event and send it later.'],
    ['Retrying every minute for ever', 'Growing pauses with chance added, a limit, and dead letters at the end.'],
    ['Following redirects or calling any URL', 'Someone can point you at your own internal servers. Allow only https to public addresses and never follow redirects.'],
  ],
  words: [
    ['At least once', 'Every event arrives, maybe more than once. The receiver drops copies by id.'],
    ['Exponential backoff with jitter', 'Each pause is longer than the last, with a random part, so retries spread out.'],
    ['Dead letter queue', 'Where messages go after the last failed try, to be looked at or replayed.'],
    ['HMAC signature', 'A hash of the message made with a shared secret. Only someone with the secret can make it.'],
    ['Head-of-line blocking', 'One slow item at the front holds up everything behind it.'],
  ],
  quiz: [
    ['One customer\'s server hangs for 30 seconds on every call. What protects the others?', ['A lane and a cap per endpoint', 'A bigger timeout', 'More retries'], 'The slow one can only use its own share of senders.'],
    ['A sender crashes after the POST but before saving "done". What happens?', ['The event is sent again, with the same id', 'The event is lost', 'The customer is charged twice'], 'At least once. The id lets them drop the copy.'],
    ['Why add a time stamp to the signature?', ['So an old message cannot be replayed by someone else', 'To make it faster', 'To sort events'], 'A copied message with an old time stamp is refused.'],
  ],
  remember: ['Save the event, then deliver it as a job.', 'One lane per endpoint, growing pauses, then dead letters.', 'At least once, signed, with an event id.'],
  questions: [
    ['How do customers keep events in order?', 'We keep order per object by keying the log on the object id, but retries can still reorder. Send a version or time on each event, and tell customers to ignore an event older than what they have.'],
    ['How do you rotate a signing secret?', 'Make a new one and sign with both for a day, with two signatures in the header. The customer switches, then the old one is removed.'],
    ['How do you stop someone from using webhooks to attack internal servers?', 'Check the URL when it is saved and again before each send: https only, the address must not be private or our own, and no redirects. Send from servers with no access to the inside network.'],
    ['Why not let customers poll instead?', 'Offer both. Polling a list endpoint with a cursor is a good backup for customers who missed events. Webhooks are faster and cheaper for both sides.'],
  ],
  pushback: [
    ['A big customer is down for a day and builds a backlog of 20 million events. What happens when they come back?', 'Their lane drains at their cap, not all at once, so they are not knocked over again. Offer a "skip to now" option and point them at the polling endpoint for the gap.'],
    ['How do you move from sending inside the request to this platform without losing events?', 'Write events to the outbox next to the old direct calls and run both, with the new path marked as a test. Compare what each delivered. Then switch customers in groups, and keep the old path off but ready for a week.'],
    ['Which numbers do you watch?', 'Time from event to first try, success on first try per endpoint, and the size of the due backlog. Alert on our own lag, not on one customer\'s failures, which are their problem unless many fail at once.'],
    ['What does it cost, and who pays?', 'Mostly sender time spent waiting on slow servers. Short timeouts, caps per endpoint and pausing dead endpoints keep it small. Some platforms charge large customers for very high volume.'],
  ],
  more: ['queues', 'idempotency', 'encryption', 'notifications'],
});
