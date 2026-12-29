lesson({
  id: 'transaction-limits', title: 'Transaction limits', line: 'At most 1,000 in any 24 hours and 10,000 for life, checked before every payment',
  idea: 'A limit is a sum over a time window. Keep running totals you can read in one step, reserve against the limit when an order starts, and release it if the order fails, so two orders at once cannot both squeeze under the cap.',
  problem: 'Two orders slip under the limit together',
  facts: [['3 windows', 'are common: per day, per month and lifetime'], ['1 reserve', 'when an order starts, so a parallel order sees it at once'], ['Rules as data', 'so compliance can change a limit without a release']],
  needs: [['Must have', 'Check before paying', 'Would this order break any limit for this user?'], ['Must have', 'Rolling and lifetime windows', 'Last 24 hours, last 30 days, ever.'], ['Must have', 'Per product and method', 'A card may have a different cap from a bank transfer.'], ['Must have', 'Change limits safely', 'An admin tool, with every change logged.'], ['Later', 'Limits that grow with trust', 'Higher caps after more checks.'], ['Not now', 'Limits shared by a household', 'Per user only.']],
  targets: [['Correct', 'Never let total volume pass a legal cap', 'These limits often come from regulation'], ['Fast', 'Under 20 ms per check', 'It sits inside order creation'], ['Explainable', 'Say which limit and how much is left', 'Users and support need a clear answer'], ['Auditable', 'Every change and every decision can be traced', 'Regulators may ask']],
  size: { users: 5, writes: 1, reads: 3, size: 200, unit: 'bytes', write: 'Orders checked', read: 'Limit reads', writeSays: 'Each order reserves, then confirms or releases.', readSays: 'Screens show "you can still spend 400 today".' },
  system: sketch({
    label: 'Architecture of a transaction limits service. Press a box to read what it does.',
    map: ['app orders limits rules', 'pay events totals admin', '. . history audit'],
    tall: ['app orders', 'limits rules', 'totals history', 'pay events', 'admin audit'],
    boxes: {
      app: ['client:App', 'Shows how much the user can still spend.'], orders: ['service:Orders', 'Asks the limits service before taking money.'], limits: ['service:Limits', 'Finds the rules for this user and checks every window.'],
      rules: ['store:Limit rules', 'Per country, product, payment method and user level. Kept in memory.'], totals: ['store:Running totals', 'Per user and window: confirmed plus reserved.'], history: ['store:Usage rows', 'One row per order with amount and time. The truth for rolling windows.'],
      pay: ['service:Payments', 'Says paid or failed.'], events: ['queue:Events', 'Paid, failed, refunded.'], admin: ['client:Admin tool', 'Compliance changes limits here.'], audit: ['store:Audit log', 'Who changed which limit, and why.'],
    },
    wires: 'app-orders orders-limits limits-rules limits-totals limits-history pay-events events-limits admin-rules ?admin-audit',
    flows: [
      { name: 'Check and reserve', steps: [
        ['Buy for 300', 'Card, in a country with a 1,000 a day cap.', 'app>orders>limits=300?', 'limits wait'],
        ['Which limits apply?', 'Day: 1,000. Lifetime for this payment method: 10,000.', 'limits>rules>limits=2 limits', 'rules ok'],
        ['Reserve in one step', 'UPDATE totals SET reserved = reserved + 300 WHERE used + reserved + 300 <= cap. Both windows, one transaction.', 'limits>totals=reserve 300', 'totals ok 850 of 1,000'],
        ['Go ahead', 'The order continues to payment. A usage row is written as reserved.', 'limits>history=o_7 300 | limits>orders>app=ok', 'app ok 150 left today'],
      ] },
      { name: 'Paid or failed', steps: [
        ['Payment succeeded', 'Reserved becomes used.', 'pay>events>limits=o_7 paid', 'totals ok used 850'],
        ['Or it failed', 'The 300 is released, so the user is not blocked by a payment that never happened.', '~pay>events>limits=o_8 failed', 'totals ok released'],
      ] },
      { name: 'Over the limit', steps: [
        ['Buy for 400', 'Only 150 is left today.', 'app>orders>limits>totals=reserve 400', 'totals bad no room'],
        ['Say which and how much', '"Daily limit reached. You can spend 150 more today, or more after 14:20."', '!limits>orders>app=limit, 150 left', 'app bad clear reason'],
      ] },
    ],
    faults: [
      { name: 'A payment event is lost', steps: [
        ['Reserved for ever?', 'The failed event never arrived.', '!pay>events=lost', 'totals wait 300 stuck'],
        ['Reservations end', 'A reservation older than the longest payment time is checked with payments and released or confirmed.', 'limits>pay>limits=o_8 status?', 'totals ok released'],
      ] },
    ],
  }),
  board: {
    load: 'A few hundred checks a second. Each one reads rules from memory and changes one or two rows.',
    map: [
      'app orders limits limits rules',
      'note1 pay events totals admin',
      'note2 sweeper history totals audit',
    ],
    zones: { 'Compliance': ['violet', 'rules admin audit'] },
    boxes: {
      app: ['client:App', 'Spend screen', 'Shows what is left'], orders: ['service:Orders', 'Before payment', 'Reserve, then pay'], limits: ['service:Limits service', 'Under 20 ms', 'Finds every rule that applies, then reserves against all windows in one transaction.'],
      rules: ['store:Limit rules', 'Data, not code', 'Country, product, level'], admin: ['client:Admin tool', 'Two people approve', 'Changes take effect at once'], audit: ['store:Audit log', 'Every change', 'Who, what, why'],
      pay: ['service:Payments', 'Paid or failed', 'Through the outbox'], events: ['queue:Events', 'By user', 'In order per user'], totals: ['store:Running totals', 'Per user and window', 'used + reserved <= cap, checked in the UPDATE.'],
      history: ['store:Usage rows', 'One per order', 'Truth for rolling windows'], sweeper: ['service:Sweeper', 'Old reservations', 'Asks payments'],
    },
    notes: { note1: ['Reserve, not check', 'A check alone lets two orders pass together. Reserving makes the second see the first.'], note2: ['Rolling windows', 'Fixed day buckets are cheap. True 24 hours sums usage rows by time.'] },
    lines: ['app>orders=buy 300', 'orders>limits=reserve', 'limits>rules=which?', 'limits>totals=+300 if room', 'limits>history=row', 'pay>events=paid', 'events>totals=confirm', 'admin>rules=change', 'admin>audit=log', '.sweeper>history=stale?'],
    draw: [
      ['Ask before taking money', 'Orders reserve against the limits before payment starts.', 'app orders limits'],
      ['Rules are data', 'Limits per country, product, method and user level live in a table, changed through an admin tool with approval and an audit log.', 'rules admin audit'],
      ['Reserve in one step', 'Every window is a running total. One conditional update per window, in one transaction, so two orders cannot both pass.', 'totals note1'],
      ['Confirm or release', 'Payment events turn reserved into used, or release it. A sweeper settles reservations that never heard back.', 'pay events history sweeper note2'],
    ],
  },
  ideas: [['Reserve against the limit', 'The check and the reservation are one step, so parallel orders see each other.'], ['Running totals per window', 'A small row per user and window answers in one read. Usage rows stay the truth.'], ['Release on failure', 'A failed or abandoned payment must give the room back, or users are blocked by nothing.'], ['Explain the no', 'Say which limit, how much is left, and when it frees up.']],
  hard: sketch({
    label: 'Two orders against a daily limit of 1,000 with 550 already used',
    map: ['o1 svc tot', 'o2 . .'],
    tall: ['o1 o2', 'svc tot'],
    boxes: { o1: 'client:Order A, 300', o2: 'client:Order B, 300', svc: 'service:Limits', tot: ['cells:Used today = 550', ''] },
    wires: 'o1-svc o2-svc svc-tot',
    flows: [
      { name: 'Check only', steps: [
        ['Both ask at once', '550 + 300 = 850. Fine, says the check, twice.', 'o1>svc>tot=room? | o2>svc>tot=room?', 'tot = 550'],
        ['Both are paid', 'Total 1,150. The cap is broken.', '!svc>tot=+300 | !svc>tot=+300', 'tot = 1150'],
      ] },
      { name: 'Reserve in one step', steps: [
        ['Both send a conditional update', 'Add 300 only if the total stays within 1,000.', 'o1>svc>tot=+300 if room | o2>svc>tot=+300 if room', 'tot = 550'],
        ['One fits, one does not', 'A gets the room. B is told 150 is left.', 'tot>svc>o1=ok | !tot>svc>o2=150 left', 'tot = 850'],
      ] },
    ],
  }),
  options: [['Reserve with a conditional update', 'Right under any load', 'Releases must never be missed', 'Any legal or money limit'], ['Check, then add after payment', 'Simple', 'Parallel orders break the cap', 'Soft limits only'], ['Sum the history on every check', 'Exact rolling windows', 'Slow for active users', 'Small volumes, or as a nightly check']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/limits/reserve', title: 'Reserve', why: 'Called by Orders before payment.', via: ['Orders', 'Limits', 'Running totals'], ask: `Idempotency-Key: o_7

{ "user": "u_9", "amount": 30000, "currency": "EUR", "product": "buy", "method": "card" }`, get: `200 OK
{ "reservation": "lr_5", "left": { "day": 15000, "lifetime": 820000 } }

409 Conflict
{ "limit": "day", "left": 15000, "frees_at": "..." }`, rules: ['All windows are reserved in one transaction, or none.', 'Amounts are converted to the limit\'s currency with the rate saved on the order.'] },
    { verb: 'POST', path: '/v1/limits/reservations/{id}/release', title: 'Release', why: 'Payment failed or the order was dropped.', via: ['Limits', 'Running totals'], ask: 'POST /v1/limits/reservations/lr_5/release', get: '200 OK', rules: ['Safe to call twice.'] },
    { verb: 'GET', path: '/v1/limits/{user}', title: 'What is left', why: 'For the spend screen.', via: ['App', 'Limits'], ask: 'GET /v1/limits/u_9', get: `200 OK
{ "day": { "cap": 100000, "left": 15000 }, "lifetime": { "cap": 1000000, "left": 820000 } }`, rules: ['May be a second behind. The reserve call is the real check.'] },
  ],
  tables: [
    { name: 'limit_rules', cols: [['id', 'bigint', 'PK'], ['country', 'text'], ['product', 'text'], ['method', 'text'], ['user_level', 'text'], ['window', 'text'], ['cap', 'bigint']], note: 'window: day, month, lifetime. The most specific matching rule wins.' },
    { name: 'limit_totals', cols: [['user_id', 'bigint'], ['window_key', 'text'], ['used', 'bigint'], ['reserved', 'bigint']], note: 'window_key like day:2027-01-04 or lifetime. CHECK (used + reserved <= cap) is enforced in the UPDATE.' },
    { name: 'limit_usage', cols: [['order_id', 'text', 'PK'], ['user_id', 'bigint'], ['amount', 'bigint'], ['status', 'text'], ['at', 'timestamp']], note: 'status: reserved, used, released. Index on user_id and at for rolling sums.' },
  ],
  stores: [['PostgreSQL', 'Totals, usage, rules', 'Conditional updates across windows in one transaction'], ['In-memory copy', 'Limit rules', 'Every check reads rules without a database trip'], ['Append-only log', 'Rule changes', 'Proof for auditors']],
  pitch: 'Before payment, Orders asks the limits service to reserve the amount. It finds every rule that applies from memory, then in one transaction does a conditional update on the running total of each window, so two parallel orders cannot both pass. Payment events turn reserved into used, or release it, and a sweeper settles reservations that never heard back. Rules are data with an audited admin tool, and a "no" always says which limit and how much is left.',
  tradeoffs: [['Day buckets for daily limits', 'A true rolling 24 hours', 'A user can spend twice the cap across midnight, unless rules say rolling'], ['Reserve before payment', 'Count after payment', 'Releases to handle'], ['Rules in a table', 'Rules in code', 'An admin tool and an audit log to build'], ['Running totals', 'Summing history each time', 'Totals must be checked against history nightly']],
  how: [
    ['Sum on every order', 'Add up the user\'s orders for the window each time. Slow, and two orders at once both pass.'],
    ['Keep running totals', 'One row per user and window, read in one step.'],
    ['Reserve, do not just check', 'A conditional update that adds the amount only if it fits.'],
    ['Release what never happened', 'Failed and abandoned payments give the room back.'],
    ['Make rules data', 'A table, an admin tool with approval, and an audit log, because compliance will change them.'],
  ],
  oops: [
    ['Checking the limit, then adding after payment', 'Two orders at once both pass. Reserve first.'],
    ['Forgetting to release on failure', 'Users get blocked by payments that never happened.'],
    ['Hard-coding limits in the code', 'Every change needs a release. Keep them as data with an audit trail.'],
  ],
  words: [
    ['Rolling window', 'The last 24 hours from now, not the calendar day.'],
    ['Lifetime limit', 'A cap on the total ever, often from regulation for users with fewer checks.'],
    ['Reservation', 'Room taken from a limit before the money moves, confirmed or released later.'],
    ['Velocity check', 'A limit on how much or how often in a short time, often used against fraud.'],
  ],
  quiz: [
    ['Two orders of 300 arrive at once with 550 of 1,000 used. How do you stop both passing?', ['Reserve with a conditional update', 'Check twice', 'A cache of the total'], 'The database lets only one of them add 300.'],
    ['A payment failed after a reservation. What must happen?', ['Release the reserved amount', 'Keep it reserved', 'Count it as used'], 'Otherwise the user is blocked by nothing.'],
    ['Why keep limits as data, not code?', ['They change often and changes must be audited', 'Code is slower', 'Databases need it'], 'Compliance changes them, and auditors ask who did.'],
  ],
  remember: ['Reserve against the limit in one step.', 'Release on failure, confirm on payment.', 'Rules as data, every change audited.'],
  questions: [
    ['How do you do a true rolling 24 hours cheaply?', 'Keep hourly buckets per user and sum the last 24 when checking, plus the current reservations. It is 24 small rows, not every order.'],
    ['Limits in one currency, orders in many. How?', 'Convert each order to the limit currency with the rate saved on the order, and store the converted amount on the usage row, so later rate changes do not move the total.'],
    ['How do you show "frees up at 14:20"?', 'For a rolling window, find the oldest usage inside it. When it falls out of the window, that room frees up.'],
  ],
  pushback: [
    ['A regulator lowers a lifetime cap. What happens to users already above it?', 'Rules carry a start date. Users above the new cap are blocked from new orders but nothing is undone. Show them why, and log the rule change with its reason.'],
    ['Orders grow 10 times. What breaks first?', 'The totals rows of very active users, and the reservation sweeper. Shard totals by user, and sweep in small batches by age.'],
    ['Which numbers do you alert on?', 'Reservations older than the longest payment time, any user whose totals disagree with their usage rows, and a sudden jump in refusals after a rule change.'],
  ],
  more: ['wallet', 'transactions', 'rate-limiting', 'payments'],
});
