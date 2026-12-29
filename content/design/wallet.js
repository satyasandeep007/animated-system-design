lesson({
  id: 'wallet', title: 'Wallet and ledger', line: 'Two taps on Withdraw at once. The balance may only go down once.',
  idea: 'A balance is a promise about money. Every change is two ledger rows that add up to zero, and the database itself refuses a withdrawal that would go below zero.',
  problem: 'Two withdrawals at the same moment',
  facts: [['2 rows', 'for every movement, one out and one in, and they add up to zero'], ['0', 'is the lowest a balance may go. The database checks it, not only the code'], ['1 key', 'per request, so a retry never moves money twice']],
  needs: [['Must have', 'Deposit', 'Money comes in from a bank or a card.'], ['Must have', 'Withdraw', 'Money goes out to a bank account.'], ['Must have', 'Transfer', 'From one wallet to another, inside the system.'], ['Must have', 'Balance and history', 'Correct to the paisa, years later.'], ['Later', 'Several currencies', 'One balance per currency.'], ['Not now', 'Interest and rewards', 'A different product.']],
  targets: [['Correctness', 'No balance below zero, no money lost or made', 'This is the whole product'], ['Speed', 'A transfer in under a second', 'People look at the screen'], ['Availability', '99.95% for moving money', 'Reading a balance may fall back to a copy'], ['History', 'Rows are never changed or deleted', 'Auditors and the law ask for it']],
  size: { users: 20, writes: 2, reads: 10, size: 1, unit: 'KB', write: 'Money movements', read: 'Balance and history reads', writeSays: 'A few hundred a second. One SQL database does it if hot accounts are handled.', readSays: 'History can come from a copy. The balance before a withdrawal cannot.' },
  system: sketch({
    label: 'Architecture of a wallet with a ledger. Press a box to read what it does.',
    map: ['app api wallet db', 'bank hooks ledger outbox', '. payout events alerts'],
    tall: ['app . bank', 'api hooks .', 'wallet ledger db', 'payout outbox events', '. alerts .'],
    boxes: {
      app: ['client:Wallet app', 'Sends one key for each tap, and the same key on a retry.'], api: ['edge:Wallet API', 'Checks the login and the key.'], wallet: ['service:Wallet', 'Moves money in one transaction: lock, check, write two rows.'],
      db: ['store:Balances', 'One row per wallet, with a rule that the balance is never below zero.'], ledger: ['store:Ledger', 'Rows are only added. Every movement is two rows that add up to zero.'], outbox: ['store:Outbox', 'Written in the same transaction, so no event is lost.'],
      bank: ['client:Bank', 'Outside. Slow, and sometimes silent.'], hooks: ['edge:Bank callbacks', 'The bank tells us that a deposit arrived.'], payout: ['service:Payouts', 'Sends withdrawals to the bank, one key each.'],
      events: ['queue:Events', 'Credited, debited, failed.'], alerts: ['service:Notify', 'Tells the person. May be a few seconds late.'],
    },
    wires: 'app-api api-wallet wallet-db wallet-ledger ?ledger-outbox outbox-events events-alerts bank-hooks hooks-wallet wallet-payout payout-bank',
    flows: [
      { name: 'Transfer', steps: [
        ['Send 500 to Ben', 'With the key tap-81. A double tap sends the same key.', 'app>api>wallet=500 to Ben', 'wallet wait'],
        ['Lock both balances', 'Always the smaller wallet id first, so two transfers never wait for each other in a circle.', 'wallet>db=lock 7, 12', 'db wait locked'],
        ['Check and write', 'Asha has 800, so 500 may go. Two ledger rows: minus 500 and plus 500.', 'wallet>db=300 and +500 | wallet>ledger=2 rows', 'db ok 300; ledger ok sum 0'],
        ['Tell the others', 'The outbox row was saved in the same transaction.', 'ledger>outbox>events>alerts=sent', 'alerts ok both told'],
      ] },
      { name: 'Deposit', steps: [
        ['The bank calls us', 'A transfer of 2,000 arrived for wallet 7.', 'bank>hooks>wallet=2,000 in', 'hooks ok signed'],
        ['Save it once', 'The bank reference is unique. The same callback twice changes nothing.', 'wallet>db=+2,000 | wallet>ledger=2 rows', 'db ok 2,300; ledger ok'],
        ['Only now can it be spent', 'Money that is still on its way is not in the balance.', 'outbox>events>alerts=credited', 'alerts ok'],
      ] },
      { name: 'Withdraw', steps: [
        ['Take 1,000 out', 'First move it to a "pending" account, so it cannot be spent twice.', 'app>api>wallet=withdraw 1,000', 'wallet wait'],
        ['Hold it in the ledger', 'Wallet minus 1,000, pending plus 1,000. Both rows now, in one transaction.', 'wallet>db=-1,000 | wallet>ledger=to pending', 'db ok 1,300; ledger ok held'],
        ['Send it to the bank', 'With the withdrawal id as the key. The bank may take hours.', 'wallet>payout>bank=1,000, w_9', 'bank wait sending'],
        ['The bank confirms', 'Pending goes out to the bank account. If it fails, pending goes back to the wallet.', 'bank>payout>wallet=done', 'ledger ok settled'],
      ] },
    ],
    faults: [
      { name: 'The bank never answers', steps: [
        ['The payout times out', 'We do not know if the money left.', '!payout>bank=no answer', 'bank down; payout wait unknown'],
        ['Keep it pending', 'Never give the money back on a guess. Ask the bank about w_9 until it knows.', 'payout>bank>payout=w_9?', 'bank ok it was sent; ledger ok settled'],
      ] },
      { name: 'The database is down', steps: [
        ['No lock, no rows', 'So nothing moves.', '!wallet>db=no answer', 'db down'],
        ['Refuse clearly', 'Showing a balance from a copy is fine. Moving money without the main database is not.', '!wallet>api>app=try again soon', 'app bad not moved; ledger ok unchanged'],
      ] },
    ],
  }),
  board: {
    load: 'About 500 money movements a second at the busiest time. Correct matters more than fast.',
    map: [
      'app api wallet db copy',
      'keys api wallet ledger events',
      'bank hooks payout outbox alerts',
      'note1 pending check sums fix',
    ],
    zones: { 'One transaction': ['amber', 'db ledger outbox'], 'Outside': ['rose', 'bank'], 'Every night': ['violet', 'check sums fix'] },
    boxes: {
      app: ['client:Wallet app', 'One key for each tap', 'The same key on every retry'], api: ['edge:Wallet API', 'Login, limits, keys', 'Turns a repeated key into the first answer, without moving money again.'], keys: ['store:Request keys', 'Unique column', 'Same key: same answer'],
      wallet: ['service:Wallet service', 'Lock, check, write', 'Locks the balance rows in a fixed order, checks there is enough, and writes two ledger rows and an outbox row in one transaction.'],
      db: ['store:Balances', 'PostgreSQL, main copy', 'CHECK balance >= 0'], copy: ['store:Standby', 'Synchronous', 'No movement is lost'], ledger: ['store:Ledger', 'Rows only added', 'Two rows, sum is zero'], outbox: ['store:Outbox', 'Same transaction', 'No event forgotten'],
      bank: ['client:Bank', 'Outside, slow', 'Deposits and payouts'], hooks: ['edge:Bank callbacks', 'Signed, may repeat', 'Bank reference is unique'], payout: ['service:Payouts', 'One key each', 'Unknown is a state'], pending: ['store:Pending', 'Ledger account', 'Money on its way out'],
      events: ['queue:Events', 'Kafka, by wallet', 'Credited, debited'], alerts: ['service:Notify', 'Listeners', 'May be late'],
      check: ['service:Compare', 'Every night', 'Ledger against bank'], sums: ['service:Balance check', 'Every night', 'Rows add up to balance'], fix: ['service:Differences', 'To a person', 'Never edited by hand'],
    },
    notes: { note1: ['Two guards', 'A row lock stops two withdrawals at once. The CHECK rule stops any bug that gets past it.'] },
    lines: ['app>api=take 500', 'api>keys=new key?', 'api>wallet=move', 'wallet>db=lock, check', 'db>copy=same time', 'wallet>ledger=2 rows', '.db>outbox=event', '.outbox>events=debited', '.events>alerts=tell', 'bank>hooks=deposit', 'hooks>wallet=credit', 'wallet>payout=send', 'payout>bank=w_9', 'payout>pending=hold', '.check>ledger=our rows', '.sums>db=balances', '.check>fix=not equal'],
    draw: [
      ['One request, one key', 'The app sends one key for each tap. A double tap or a retry gives the first answer back.', 'app api keys'],
      ['Move money in one transaction', 'I lock the balance rows in a fixed order, check that there is enough, and write two ledger rows and an outbox row together. A CHECK rule refuses a negative balance even if my code has a bug.', 'wallet db copy ledger outbox note1'],
      ['Money from and to the bank', 'Deposits arrive by callback and count once per bank reference. Withdrawals wait in a pending account until the bank confirms.', 'bank hooks payout pending'],
      ['Tell people', 'Events leave through the outbox, so a notification is never lost, only late.', 'events alerts'],
      ['Check every night', 'The ledger must match the bank, and the rows must add up to every balance. Differences go to a person.', 'check sums fix'],
    ],
  },
  ideas: [['Two rows per movement', 'One account goes down, another goes up by the same amount. Money is never made or lost by accident.'], ['The database guards the floor', 'A CHECK rule on the balance makes a negative balance impossible, even with a bug in the code.'], ['Pending is an account', 'Money on its way out sits in its own ledger account, so it can neither be spent nor forgotten.'], ['Balance is a cache of the ledger', 'Kept in the same transaction for speed, and checked against the sum of the rows every night.']],
  hard: sketch({
    label: 'Two withdrawals from the same wallet at the same moment',
    map: ['tap1 svc row', 'tap2 . .'],
    tall: ['tap1 tap2', 'svc row'],
    boxes: { tap1: 'client:Phone', tap2: 'client:Laptop', svc: 'service:Wallet', row: ['store:Balance 800', 'One row, two people reading it.'] },
    wires: 'tap1-svc tap2-svc svc-row',
    flows: [
      { name: 'Read, then write', steps: [
        ['Both ask for 600', 'From the phone and the laptop, in the same millisecond.', 'tap1>svc=600 | tap2>svc=600', 'svc wait 2 requests'],
        ['Both read 800', 'Both think: enough.', 'row>svc=800', 'row - 800'],
        ['Both write 200', 'The bank pays out 1,200 and the wallet says 200.', '!svc>row=200 | !svc>row=200', 'row bad 200, 1,200 gone'],
      ] },
      { name: 'Lock the row', steps: [
        ['The first one locks', 'SELECT ... FOR UPDATE.', 'tap1>svc>row=lock', 'row wait locked'],
        ['The second one waits', 'It cannot read the row for update yet.', '~tap2>svc=waiting', 'svc wait'],
        ['First takes 600', 'Commit, and the lock is free.', 'svc>row=200', 'row ok 200'],
        ['Second reads 200', 'Not enough. A clear "no".', '!svc>tap2=not enough', 'tap2 bad refused; row ok 200'],
      ] },
      { name: 'One conditional update', steps: [
        ['Both send one statement', 'UPDATE balances SET amount = amount - 600 WHERE id = 7 AND amount >= 600.', 'tap1>svc>row=minus 600 if enough | tap2>svc>row=minus 600 if enough', 'row wait'],
        ['The database orders them', 'One changes a row. The other changes none.', 'row>svc>tap1=done | !row>svc>tap2=0 rows', 'row ok 200; tap1 ok; tap2 bad not enough'],
      ] },
    ],
  }),
  options: [['Lock the row', 'Simple, always right', 'Waiting on a busy wallet', 'Most wallets'], ['Conditional update', 'No waiting, one statement', 'Harder to read the old value', 'Hot wallets with many small debits'], ['Version check and retry', 'No locks held', 'Many retries under load', 'Rare clashes only'], ['Check in code only', 'Easy to write', 'Spends money twice', 'Never']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/transfers', title: 'Transfer', why: 'Moves money between two wallets inside the system.', via: ['Wallet API', 'Wallet', 'Balances', 'Ledger'], ask: `Idempotency-Key: tap-81

{
  "from": "w_7",
  "to": "w_12",
  "amount": 50000,   // paise
  "currency": "INR"
}`, get: `201 Created
{ "id": "tr_44", "status": "done", "balance": 30000 }`, rules: ['The same key with the same body returns the first answer.', 'The same key with a different amount returns 422.', '409 if there is not enough money. The balance never goes below zero.'] },
    { verb: 'POST', path: '/v1/withdrawals', title: 'Withdraw', why: 'Money leaves to a bank account. It can take hours.', via: ['Wallet API', 'Wallet', 'Payouts', 'Bank'], ask: `Idempotency-Key: wd-9

{ "wallet": "w_7", "amount": 100000, "bank_account": "ba_3" }`, get: `202 Accepted
{ "id": "w_9", "status": "pending" }`, rules: ['The money moves to pending at once, so it cannot be spent again.', 'Final states: sent or returned. A timeout is neither.', 'New bank accounts may have a waiting period before the first withdrawal.'] },
    { verb: 'GET', path: '/v1/wallets/{id}', title: 'Balance', why: 'What the person can spend right now.', via: ['Wallet API', 'Balances'], ask: 'GET /v1/wallets/w_7', get: `200 OK
{ "id": "w_7", "available": 130000, "pending_out": 100000, "currency": "INR" }`, rules: ['Read from the main database when the next step moves money.', 'A copy is fine for showing the screen.'] },
    { verb: 'GET', path: '/v1/wallets/{id}/entries', title: 'History', why: 'Every movement, newest first.', via: ['Wallet API', 'Read copy'], ask: 'GET /v1/wallets/w_7/entries?after=e_9120&limit=50', get: `200 OK
{ "items": [{ "id": "e_9119", "amount": -50000, "kind": "transfer" }], "next": "e_9069" }`, rules: ['Cursor paging by entry id. Page numbers break when new rows arrive.', 'May be a second behind. Say so if it matters.'] },
  ],
  tables: [
    { name: 'wallets', cols: [['id', 'bigint', 'PK'], ['owner_id', 'bigint'], ['currency', 'text'], ['balance', 'bigint'], ['version', 'bigint']], note: 'CHECK (balance >= 0). The database refuses any update that breaks it.' },
    { name: 'ledger_entries', cols: [['id', 'bigint', 'PK'], ['movement_id', 'bigint', 'movements'], ['account_id', 'bigint'], ['amount', 'bigint'], ['at', 'timestamp']], note: 'All rows of one movement add up to zero. Never updated or deleted.' },
    { name: 'movements', cols: [['id', 'bigint', 'PK'], ['key', 'text'], ['kind', 'text'], ['status', 'text'], ['created_at', 'timestamp']], note: 'key is unique. kind: deposit, transfer, withdrawal. status: pending, done, returned.' },
    { name: 'outbox', cols: [['id', 'bigint', 'PK'], ['topic', 'text'], ['body', 'json'], ['sent_at', 'timestamp']], note: 'Written in the same transaction as the ledger rows.' },
  ],
  stores: [['PostgreSQL with a synchronous standby', 'Balances, ledger, movements', 'Row locks, CHECK rules, unique keys, and nothing lost when a machine dies'], ['Kafka through an outbox', 'Credited, debited', 'Notifications and reports hear about every movement'], ['Read copy', 'History and statements', 'Keeps long reads away from the money path']],
  pitch: 'Every request has an idempotency key. A transfer locks both balance rows in id order, checks there is enough, and writes two ledger rows and an outbox row in one transaction. A CHECK rule makes a negative balance impossible even with a bug. Withdrawals sit in a pending account until the bank confirms, and a nightly job checks that the rows add up to every balance and match the bank.',
  tradeoffs: [['A row lock', 'Read, then write in code', 'Busy wallets wait a few milliseconds'], ['A balance row next to the ledger', 'Summing all rows on each read', 'Two places to keep equal, so we check them nightly'], ['Pending as an account', 'A flag on the withdrawal', 'More rows, but the books always add up'], ['One SQL database', 'Sharding from day one', 'A limit far ahead, and simple transactions now']],
  how: [
    ['Start with one number', 'UPDATE wallet SET balance = balance - 600. It works until two requests come at once, or the server crashes after the bank call.'],
    ['Add a ledger', 'Every movement becomes two rows that add up to zero. The balance can be rebuilt from them at any time.'],
    ['Stop the race', 'Lock the row, or use one conditional UPDATE. Add a CHECK rule so the database refuses a negative balance anyway.'],
    ['Stop the double tap', 'An idempotency key per request, saved in a unique column in the same transaction.'],
    ['Money that leaves', 'A pending account for withdrawals, a key sent to the bank, and "unknown" as a real state after a timeout.'],
    ['Trust, but check', 'Every night: rows add up to balances, and the ledger matches the bank. Differences go to a person.'],
  ],
  oops: [
    ['Reading the balance, checking in code, then writing', 'Two requests both see enough money. Lock the row or put the check in the UPDATE.'],
    ['Changing a ledger row to fix a mistake', 'Add new rows that reverse it. The history must show what happened and when.'],
    ['Giving money back after a bank timeout', 'The money may have left. Keep it pending and ask the bank first.'],
    ['Money in a float', 'Whole numbers in the smallest unit, with the currency next to them.'],
  ],
  words: [
    ['Double-entry ledger', 'Every movement is written twice, out of one account and into another. The sum is always zero.'],
    ['Available and pending', 'What can be spent now, and what is on its way out or in.'],
    ['Pessimistic locking', 'Lock the row first, so others wait. SELECT ... FOR UPDATE.'],
    ['Optimistic locking', 'Do not lock. Check a version number when you write, and retry if it changed.'],
    ['Reconciliation', 'Comparing your books with the bank, line by line.'],
  ],
  quiz: [
    ['Two withdrawals read a balance of 800 at the same time. What stops both from taking 600?', ['A row lock or a conditional update', 'A cache in front of the database', 'A faster server'], 'Only the database can decide which one came first.'],
    ['A withdrawal to the bank timed out. What do you do with the money?', ['Keep it pending and ask the bank', 'Put it back in the wallet', 'Mark it as sent'], 'A timeout means "unknown". Either guess can lose money.'],
    ['How do you correct a wrong ledger row?', ['Add rows that reverse it', 'Update the row', 'Delete the row'], 'The ledger is a history. It only grows.'],
  ],
  remember: ['Two rows per movement, and they add up to zero.', 'Lock the row or check in the UPDATE, and let a CHECK rule guard the floor.', 'A timeout is unknown, so money stays pending.'],
  questions: [
    ['One merchant wallet gets 2,000 credits a second. What happens?', 'Its balance row becomes a hot spot, because every credit locks it. Split it into several sub-wallets and pick one at random for each credit, or write the ledger rows at once and add them to the balance in small batches. Debits still need the real total, so they lock all parts or read the sum.'],
    ['How do you show a balance quickly from a ledger with billions of rows?', 'Keep a balance row updated in the same transaction as the ledger rows. The rows stay the truth, and a nightly job checks that they add up to the balance.'],
    ['How do you support several currencies?', 'One wallet per currency, never one balance with mixed money. A conversion is two movements through an exchange account, with the rate saved on the movement.'],
    ['Why not keep balances in Redis for speed?', 'Redis can lose recent writes when a machine fails, and it has no CHECK rules or transactions across keys. Use it to show a balance, never to decide one.'],
    ['How do you stop fraud with stolen accounts?', 'Limits per day and per new bank account, a waiting period after the bank account changes, and a risk check before large withdrawals. All of them run before the money moves to pending.'],
  ],
  pushback: [
    ['Movements grow 10 times. What breaks first?', 'Hot wallets, not the database size. Split busy wallets into sub-accounts, keep transactions short, and only then shard by wallet id. A transfer between two shards then needs a saga with a pending step on each side.'],
    ['How do you move from a balance column to a real ledger without downtime?', 'Write ledger rows for every new movement next to the old update, and add an opening-balance row for each wallet. Compare the sum of rows with the old column every night. When they match for weeks, make the ledger the truth and the column a cache.'],
    ['Which numbers do you alert on?', 'Any wallet whose rows do not add up to its balance, which must be zero. Withdrawals pending longer than the bank usually takes. Lock wait time on balance rows, which is the first sign of a hot wallet.'],
    ['What do auditors ask of a wallet?', 'A ledger nobody can change, a record of who made every manual correction and why, and proof that the books match the bank every day. Keep those records for the years the law asks.'],
  ],
  more: ['transactions', 'idempotency', 'outbox', 'payments'],
});
