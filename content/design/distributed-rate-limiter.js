lesson({
  id: 'distributed-rate-limiter', title: 'Distributed rate limiter', line: 'Fifty servers, one shared limit of 100 requests a minute per customer',
  idea: 'Each server sees only its own traffic, so the count must live in one shared place that answers in a millisecond. Count and check in one step, and decide what to do when that place is down.',
  problem: 'Fifty servers, each with its own count',
  facts: [['1 ms', 'is all the time a limit check may add to a request'], ['1 step', 'to count and check, or two requests both see room for one more'], ['429', 'is the answer when the limit is reached, with a time to try again']],
  needs: [['Must have', 'Limits per key', 'Per customer, per API key, per IP, per endpoint.'], ['Must have', 'Shared across servers', 'The limit holds for all servers together.'], ['Must have', 'Clear answers', '429 with headers that say how many are left and when to retry.'], ['Must have', 'Change limits without deploys', 'Support raises a limit for one customer.'], ['Later', 'Limits per region', 'Each region counts on its own.'], ['Not now', 'Bot detection', 'A different system.']],
  targets: [['Fast', 'Under 1 ms added at p99', 'It runs on every request'], ['Available', 'Requests go on if the limiter is down', 'A broken limiter must not stop the business'], ['Close enough', 'A few percent over the limit is fine', 'Exact would cost far more'], ['Fair', 'One customer cannot use up shared capacity', 'That is the whole point']],
  size: { users: 5, writes: 2000, reads: 1, size: 100, unit: 'bytes', write: 'Requests checked', read: 'Counter updates', writeSays: 'Every request of every customer goes through it.', readSays: 'Counters are tiny and live in memory.' },
  system: sketch({
    label: 'Architecture of a distributed rate limiter. Press a box to read what it does.',
    map: ['client gateway api . ', 'rules local redis metrics'],
    tall: ['client gateway', 'rules local', 'api redis', 'metrics .'],
    boxes: {
      client: ['client:Customer', 'Calls our API with an API key.'], gateway: ['edge:API servers', 'Fifty of them. Each asks the limiter before doing any work.'], api: ['service:Business logic', 'Only reached when the request is allowed.'],
      rules: ['store:Limit rules', 'Customer 7: 100 a minute. Kept in memory and refreshed every few seconds.'], local: ['cache:Local counts', 'A small count in each server, for a backup when Redis is gone.'], redis: ['cache:Redis cluster', 'Shared counters. A script counts and checks in one step.'],
      metrics: ['service:Metrics', 'Who is near or over their limit.'],
    },
    wires: 'client-gateway gateway-api gateway-rules gateway-redis ?gateway-local ?gateway-metrics',
    flows: [
      { name: 'Allowed', steps: [
        ['A request with key k_7', 'Any of the fifty servers can get it.', 'client>gateway=GET /orders', 'gateway wait'],
        ['Which limit?', 'From memory: 100 a minute for this customer.', 'gateway>rules=k_7?', 'rules ok 100 / min'],
        ['Count and check, one step', 'A small script adds one and compares, so two servers can never both take the last slot.', 'gateway>redis>gateway=+1, ok?', 'redis ok 57 of 100'],
        ['Go on', 'Headers say 43 left.', 'gateway>api>gateway>client=200', 'client ok 200'],
      ] },
      { name: 'Over the limit', steps: [
        ['Request 101 in this minute', 'From any server.', 'client>gateway>redis=+1, ok?', 'redis bad 101 of 100'],
        ['Refuse before any work', '429 with Retry-After: 12.', '!gateway>client=429', 'client bad wait 12 s; api - not called'],
        ['Count it', 'So we see who hits limits.', 'gateway>metrics=over', 'metrics ok'],
      ] },
    ],
    faults: [
      { name: 'Redis is down', steps: [
        ['The check times out', 'We give it 5 ms at most.', '!gateway>redis=no answer', 'redis down'],
        ['Fall back to a local count', 'Each server allows its share, 100 divided by 50, so the total stays close.', 'gateway>local>gateway=2 each', 'local ok rough limit'],
        ['Keep serving', 'Failing open keeps the business up. For login or money endpoints you may fail closed instead.', 'gateway>api=go on', 'api ok'],
      ] },
    ],
  }),
  board: {
    load: 'About 100,000 requests a second at the busiest time. Each check reads and writes one tiny counter.',
    map: [
      'client lb gateway rules config',
      'note1 lb gateway redis redis',
      'note2 api local metrics alerts',
    ],
    zones: { 'Shared counters': ['amber', 'redis'] },
    boxes: {
      client: ['client:Customer', 'API key', 'Gets headers with what is left'], lb: ['edge:Load balancer', 'Spreads requests', 'Any server can get any key'], gateway: ['service:API servers', 'Check before work', 'Ask the limiter first, with a 5 ms timeout. Refuse with 429 before touching the database.'],
      rules: ['store:Limit rules', 'In memory', 'Refreshed every 10 s'], config: ['service:Limit admin', 'Support tool', 'Raise one customer'], redis: ['cache:Redis cluster', 'Sharded by key', 'A Lua script counts and checks in one step, so no two servers take the same last slot.'],
      api: ['service:Business logic', 'Only if allowed', 'Never sees floods'], local: ['cache:Local counts', 'Per server', 'Used when Redis fails'], metrics: ['service:Metrics', 'Allowed and refused', 'Per customer'], alerts: ['service:Alerts', 'Abuse and errors', 'Limiter failing open'],
    },
    notes: { note1: ['Token bucket', 'Tokens refill at a steady rate. Bursts are fine up to the bucket size.'], note2: ['Fail open or closed', 'Open for normal APIs. Closed for login and money endpoints.'] },
    lines: ['client>lb=request', 'lb>gateway=any server', 'gateway>rules=limit?', 'config>rules=change', 'gateway>redis=+1?', 'gateway>api=allowed', '.gateway>local=fallback', '.gateway>metrics=allowed?', '.metrics>alerts=abuse'],
    draw: [
      ['Every request is checked first', 'Any server can get any customer, so the limit cannot live in one server.', 'client lb gateway'],
      ['The rule comes from memory', 'Limits per customer and endpoint, kept in each server and refreshed often, so support can change them without a deploy.', 'rules config'],
      ['Count and check in one step', 'A script in Redis adds one and checks the limit together. With a token bucket the customer may burst, then gets a steady rate.', 'redis note1'],
      ['Decide what happens when it breaks', 'If Redis does not answer in 5 ms, use a rough local share. Normal APIs stay open, login and money endpoints close.', 'local note2 api'],
      ['Watch it', 'Who is refused and how often, and whether the limiter itself fails open.', 'metrics alerts'],
    ],
  },
  ideas: [['One shared count', 'All servers count in the same place, so the limit holds across them.'], ['Atomic count and check', 'A script runs as one step in Redis. Reading and then writing in two calls lets two servers take the last slot.'], ['Token bucket', 'Allows short bursts and a steady rate. Two numbers per key: tokens left and last refill time.'], ['Fail open, mostly', 'A broken limiter should not stop the business, except where abuse costs money or safety.']],
  hard: sketch({
    label: 'Fifty servers and one limit',
    map: ['s1 store', 's2 .'],
    tall: ['s1 s2', 'store .'],
    boxes: { s1: 'service:Server 1', s2: 'service:Server 2', store: ['cells:Count for k_7 = 99', ''] },
    wires: 's1-store s2-store',
    flows: [
      { name: 'Count in each server', steps: [
        ['Each server allows 100', 'Server 1 counts its own requests, server 2 its own.', 's1>store=own count | s2>store=own count', 'store = 99'],
        ['The customer gets 100 per server', 'With fifty servers, that is 5,000 a minute.', '!s1>store=ok | !s2>store=ok', 'store = 5000'],
      ] },
      { name: 'Read, then write', steps: [
        ['Both read 99', 'One slot left.', 'store>s1=99 | store>s2=99', 'store = 99'],
        ['Both write 100', 'Both allowed. The limit is broken by one, and under load by many.', '!s1>store=100 | !s2>store=100', 'store = 100'],
      ] },
      { name: 'One step in Redis', steps: [
        ['Both send "add one and check"', 'Redis runs scripts one at a time.', 's1>store=+1 if < 100 | s2>store=+1 if < 100', 'store = 100'],
        ['One yes, one no', 'Server 2 answers 429.', 'store>s1=yes | !store>s2=no', 'store = 100'],
      ] },
    ],
  }),
  options: [['Token bucket in Redis', 'Bursts plus a steady rate, two numbers per key', 'A script to write and test', 'Most public APIs'], ['Sliding window counter', 'Smooth, few numbers', 'Slightly rough at the edges', 'Simple per-minute limits'], ['Fixed window', 'One INCR and an expiry', 'Twice the limit at the edge of two windows', 'Internal or rough limits'], ['Sliding window log', 'Exact', 'One entry per request, a lot of memory', 'Small, strict limits like login tries']],
  pick: 0,
  apis: [
    { verb: 'ANY', path: '/v1/*', title: 'Every API call', why: 'The limiter runs in front of all of them.', via: ['API servers', 'Redis cluster'], ask: `GET /v1/orders
Authorization: Bearer k_7`, get: `200 OK
RateLimit-Limit: 100
RateLimit-Remaining: 43
RateLimit-Reset: 12

429 Too Many Requests
Retry-After: 12`, rules: ['Checked before any database work.', 'Retry-After tells good clients when to come back.'] },
    { verb: 'PUT', path: '/v1/limits/{customer}', title: 'Change a limit', why: 'Support raises or lowers one customer.', via: ['Limit admin', 'Limit rules'], ask: `{ "endpoint": "*", "per_minute": 500, "burst": 100 }`, get: '200 OK', rules: ['Takes effect within 10 seconds on all servers.', 'Every change is logged with who made it.'] },
  ],
  tables: [
    { name: 'limit_rules', cols: [['customer_id', 'bigint'], ['endpoint', 'text'], ['per_minute', 'int'], ['burst', 'int'], ['updated_by', 'text']], note: 'Unique on customer_id and endpoint. A row with customer_id empty is the default.' },
    { name: 'redis keys', cols: [['rl:k_7:orders', 'hash'], ['tokens', 'number'], ['refilled_at', 'ms']], note: 'Each key expires when the bucket would be full again, so idle customers cost no memory.' },
  ],
  stores: [['Redis cluster', 'Counters', 'In memory, a millisecond away, and runs scripts one at a time'], ['PostgreSQL', 'Limit rules', 'Few rows, changed rarely, copied into each server']],
  pitch: 'Every API server checks the limit before doing any work. The rule comes from memory, and the count lives in a Redis cluster sharded by key. A Lua script does a token bucket in one step: refill by time passed, take a token if there is one. A request over the limit gets 429 with Retry-After. If Redis does not answer in 5 ms, each server falls back to a local share of the limit and fails open, except on login and money endpoints, which fail closed.',
  tradeoffs: [['Shared counters in Redis', 'A count in each server', 'One more network hop, about a millisecond'], ['Fail open', 'Fail closed', 'A short time without limits when Redis is down'], ['A few percent over the limit', 'Exact limits', 'Rare small overruns, much less cost'], ['Token bucket', 'Fixed window', 'A script instead of one INCR']],
  how: [
    ['Count in memory', 'Each server counts per key. With fifty servers the real limit is fifty times too high.'],
    ['Share the count', 'Move counters to Redis, so every server sees the same number.'],
    ['Count and check together', 'INCR returns the new value, or use a script, so no two servers take the last slot.'],
    ['Allow bursts', 'Switch from a fixed window to a token bucket, so a customer can send 20 at once but not 2,000 a minute.'],
    ['Survive Redis going down', 'A short timeout, a local fallback share, and a clear choice between failing open and closed.'],
    ['Change limits without deploys', 'Rules in a table, cached in each server, with an admin tool for support.'],
  ],
  oops: [
    ['Reading the count, then writing it in a second call', 'Two servers both see room. Use INCR or one script.'],
    ['Letting a broken limiter take the API down', 'Give it a timeout of a few milliseconds and a fallback.'],
    ['Limiting only by IP', 'Many users share one IP, and attackers have many. Limit by API key or user as well.'],
  ],
  words: [
    ['Token bucket', 'A bucket fills with tokens at a steady rate. Each request takes one. Empty means wait.'],
    ['Sliding window', 'Counts the last minute at any moment, not the calendar minute.'],
    ['Fail open', 'If the limiter breaks, let requests through.'],
    ['429 Too Many Requests', 'The HTTP answer for "slow down", with Retry-After.'],
  ],
  quiz: [
    ['Fifty servers each count 100 a minute on their own. What is the real limit?', ['5,000 a minute', '100 a minute', '2 a minute'], 'Each server allows 100 because none sees the others.'],
    ['Why use a script in Redis instead of GET then SET?', ['Count and check must happen as one step', 'Scripts are cheaper to store', 'GET is not allowed in a cluster'], 'Two servers can read the same count between your GET and SET.'],
    ['Redis does not answer. What should a normal API do?', ['Use a rough local limit and keep serving', 'Refuse every request', 'Wait until Redis is back'], 'A broken limiter should not stop the business.'],
  ],
  remember: ['One shared count, checked and changed in one step.', 'Token bucket for bursts plus a steady rate.', 'A timeout and a fallback, open or closed by endpoint.'],
  questions: [
    ['How do you run this in several regions?', 'Count in each region and give each a share of the global limit, or sync counts every second or so. Exact global limits across oceans cost 100 ms per request, which is too much.'],
    ['One customer is so busy that their key is hot in Redis. What do you do?', 'Give that key a local token bucket in each server for most of the limit, and only sync with Redis now and then. Or split the key into a few sub-keys and add them up.'],
    ['How do you limit by cost instead of by count?', 'Give each endpoint a weight, for example 1 for a read and 10 for a report, and take that many tokens.'],
    ['Where should the limiter run?', 'At the edge or gateway, before any work. A second, smaller limit inside a service protects it from other internal services.'],
  ],
  pushback: [
    ['Traffic grows 10 times. What breaks first?', 'The Redis cluster, because every request is a write. Add shards by key, keep connections pooled, and for the busiest keys count locally and sync in batches.'],
    ['How do you roll out a new, stricter limit without angering customers?', 'Run it in a "log only" mode first and count who would be refused. Tell those customers, give them headers showing the new limit, then switch to enforcing in groups.'],
    ['Which numbers do you watch?', 'Time added by the check at p99, how often the limiter fails open, and refused requests per customer. A jump in fail-open means you are running without limits.'],
    ['Who owns the limits?', 'The platform team owns the limiter. Each product team owns the limits for its endpoints, as data, so they can change them without asking.'],
  ],
  more: ['rate-limiting', 'rate-limiter', 'api-gateway', 'circuit-breaker'],
});
