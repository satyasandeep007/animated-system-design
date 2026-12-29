lesson({
  id: 'payments', title: 'Payment system', line: 'The bank did not answer. Did the money move?',
  idea: 'A timeout means "I do not know". Never guess: write down what you meant to do, ask again, and compare every day.',
  problem: 'A charge with no answer',
  facts: [['3 answers', 'yes, no and "we do not know yet". Many systems forget the third'], ['Two sides', 'to every movement in the books, and they add up to zero'], ['Every night', 'our books are compared with those of the bank']],
  needs: [['Must have', 'Charge', 'Take money once for one order.'], ['Must have', 'Refund', 'All or a part of it.'], ['Must have', 'Books', 'Explain every cent, years later.'], ['Must have', 'Pay out', 'Sellers get their share.'], ['Later', 'Several banks', 'Switch if one is down or expensive.'], ['Not now', 'Storing card numbers', 'A specialist company does that for us.']],
  targets: [['Correctness', 'Never charge twice, never lose a payment', 'Nothing else matters as much'], ['Speed', 'An answer in a few seconds', 'Banks are slow, so show progress'], ['Availability', '99.99% to accept a payment', 'No payments, no business'], ['History', 'Nothing is changed or deleted', 'The law asks for it']],
  size: { users: 5, writes: 0.3, reads: 10, size: 2, unit: 'KB', write: 'Payments', read: 'Status and history reads', writeSays: 'Small. Correct matters here, not fast.', readSays: 'Easy to serve from copies, except for a balance.' },
  system: sketch({
    label: 'Architecture of a payment system. Press a box to read what it does.',
    map: ['shop api pay db', '. hooks bank ledger', 'check files events mail'],
    tall: ['shop api .', 'hooks pay db', 'bank ledger events', 'files check mail'],
    boxes: {
      shop: ['client:Checkout', 'Makes one key per order attempt and sends it on every retry.'], api: ['edge:Payment API', 'Checks the key and the caller.'], pay: ['service:Payments', 'Moves a payment through its states. It writes before and after each outside call.'], db: ['store:Payment data', 'State, key and tries.'],
      bank: ['client:Card company', 'Outside. Slow, sometimes silent.'], hooks: ['edge:Webhooks', 'The card company calls us when something changes.'], ledger: ['store:Ledger', 'Rows are only added. Every movement has two sides.'],
      events: ['queue:Events', 'Paid, refunded.'], mail: ['service:Receipts', 'And everything else that follows a payment.'], files: ['store:Daily file', 'What the card company says happened yesterday.'], check: ['service:Compare', 'Our books against theirs, line by line.'],
    },
    wires: 'shop-api api-pay pay-db pay-bank pay-ledger bank-hooks bank-files files-check ledger-events events-mail ?hooks-pay ?check-ledger ?check-pay',
    flows: [
      { name: 'Charge', steps: [
        ['Pay 500 for order 7', 'With the key order-7-try-1.', 'shop>api>pay=500', 'pay wait'],
        ['Write down the plan first', 'State: "processing". If we crash now, we still know what we wanted.', 'pay>db=processing', 'db wait processing'],
        ['Call the card company', 'With the same key, so they can also refuse a double.', 'pay>bank>pay=charge 500', 'bank ok charged'],
        ['Save the result and the books', 'State and ledger rows in one transaction.', 'pay>db=paid | pay>ledger=2 rows', 'db ok paid; ledger ok adds up to 0'],
        ['Answer, and tell the others', 'The receipt can take its time.', 'pay>api>shop=paid | ledger>events>mail=paid', 'shop ok paid; mail ok receipt'],
      ] },
      { name: 'They call us', steps: [
        ['Some payments take minutes', 'The person must confirm in the bank app.', 'pay>bank=charge 500', 'bank wait asks the person; db wait processing'],
        ['The card company calls back', 'We check the signature, then save the message before anything else.', 'bank>hooks>pay=succeeded', 'hooks ok checked'],
        ['Move the state', 'Only from "processing" to "paid". If it is already paid, nothing happens, because webhooks often come twice.', 'pay>db=paid | pay>ledger=2 rows', 'db ok paid; ledger ok'],
      ] },
      { name: 'Compare every night', steps: [
        ['Their file arrives', 'Every payment they saw yesterday.', 'bank>files>check=file', 'files ok 48,211 lines'],
        ['Match line by line', 'By key and amount.', 'ledger>check=our lines', 'check wait comparing'],
        ['One line is only theirs', 'They charged and we never knew. This is found by a computer, not by an angry customer.', '~check>pay>db=repair', 'check bad 1 missing; db ok repaired'],
        ['Now it matches', 'A person looks at what the computer cannot repair.', '', 'check ok all match'],
      ] },
    ],
    faults: [
      { name: 'We crash after the call', steps: [
        ['The money was taken', 'And our server died before saving it.', '!pay>bank=charge 500', 'pay down; bank ok charged; db wait processing'],
        ['A job looks for old "processing"', 'Older than a minute? Ask the card company about that key.', 'pay>bank>pay=order-7?', 'pay ok back; bank ok yes, charged'],
        ['Finish it', 'No second charge, no lost payment.', 'pay>db=paid | pay>ledger=2 rows', 'db ok paid; ledger ok'],
      ] },
      { name: 'Card company is down', steps: [
        ['Nobody answers', 'The breaker opens.', '!pay>bank=no answer', 'bank down'],
        ['Tell the truth', '"We are still checking your payment." Not "failed", and not "paid".', '~pay>api>shop=checking', 'shop wait checking; db wait processing'],
        ['New payments may use another company', 'But never the one that is still unknown. It could be paid twice.', '', 'pay ok company 2 for new'],
      ] },
      { name: 'Database is down', steps: [
        ['We cannot write down the plan', 'So we do not call the bank.', '!pay>db=no answer', 'db down'],
        ['Refuse', 'Losing a sale is better than losing track of money.', '!pay>api>shop=try again soon', 'shop bad not charged; bank - not called'],
      ] },
    ],
  }),
  board: {
    load: 'Only about 50 payments a second at the busiest time. So we choose correct over fast.',
    map: [
      'shop api pay route bank',
      'keys api pay route bank2',
      'hooks hookq pay paydb copy',
      'note1 asker ledger paydb outbox',
      'files check fix events mail',
    ],
    zones: { 'Card companies': ['rose', 'bank bank2'], 'Our books': ['amber', 'paydb copy outbox'], 'Every night': ['violet', 'files check fix'] },
    boxes: {
      shop: ['client:Checkout', 'One key for each order', 'Sends the same key on every retry'], api: ['edge:Payment API', 'Login, checks, limits', 'Never sees the card number. The page of the card company gives us a token instead.'], keys: ['store:Request keys', 'PostgreSQL, unique', 'Same key again: the same answer'],
      pay: ['service:Payment service', 'Moves the state', 'created, processing, paid or failed. Writes before and after every call to the outside. A timeout is not a no. It means "unknown", so it stays in processing until we have asked again.'], route: ['service:Company choice', 'Cost and health', 'Picks a card company. Changes only if the first one surely did nothing.'],
      bank: ['client:Card company A', 'Outside, slow', 'Gets our payment id as its key'], bank2: ['client:Card company B', 'Outside, second choice', 'For days when A is down'], hooks: ['client:Their callbacks', 'Signed, may come twice', 'In any order'], hookq: ['queue:Callback inbox', 'Save, answer 200', 'Work on it afterwards'],
      asker: ['service:Asker', 'Every minute', 'What happened to old "processing" ones?'], paydb: ['store:Payment data', 'PostgreSQL, one main copy', 'State and history of each payment. State, ledger rows and outbox row are saved in one transaction.'], copy: ['store:Standby', 'Same time, other zone', 'No payment is lost'],
      ledger: ['store:Ledger', 'Rows are only added', 'Two sides, and the sum is zero'], outbox: ['store:Outbox', 'Same transaction', 'No event is forgotten'], events: ['queue:Events', 'Kafka, by payment', 'paid, failed, refunded'], mail: ['service:Receipts, orders', 'Listeners', 'May be a minute late'],
      files: ['store:Daily file', 'From each company', 'What they think happened'], check: ['service:Compare', 'Line by line', 'Our books against theirs'], fix: ['service:Differences', 'Known ones by itself', 'A person looks at the rest'],
    },
    notes: { note1: ['Three answers', 'Yes, no, and "we do not know yet". Most bugs come from forgetting the third.'] },
    lines: ['shop>api=pay 500', 'api>keys=new key?', 'api>pay=charge', 'pay>route=send', 'route>bank=500, id p_7', 'route>bank2=A is down', 'hooks>hookq=p_7 paid', '.hookq>pay=paid', 'pay>paydb=state', 'paydb>copy=same time', 'pay>ledger=2 rows', '.asker>pay=still open?', '.paydb>outbox=event', '.outbox>events=paid', '.events>mail=paid', '.files>check=their lines', '~check>ledger=our lines', '.check>fix=not equal'],
    draw: [
      ['One request, one key', 'The checkout sends one key for each order. The same key again gives the same answer and never a second charge.', 'shop api keys pay paydb'],
      ['Call the outside', 'First I write down what I am going to do. Then I call. A timeout means that I do not know.', 'route bank bank2 note1'],
      ['Learn the result', 'The answer, their callback, or my own question a minute later. All three lead to the same state change.', 'hooks hookq asker'],
      ['The books', 'Every movement has two rows that add up to zero. Rows are never changed, only added.', 'ledger copy outbox events mail'],
      ['Compare every night', 'Their file against our ledger. This finds what everything else has missed.', 'files check fix'],
    ],
  },
  ideas: [['Write first, then call', 'If the plan is saved, every crash can be repaired.'], ['Unknown is a state', 'A timeout is neither yes nor no. Keep it open until someone who knows has answered.'], ['A ledger', 'Rows are added, never changed. A mistake is corrected with a new row.'], ['Whole numbers', 'Money is counted in the smallest unit, with its currency. Never in decimals such as 0.1.'], ['Authorise, then capture', 'First keep the amount on the card, take it when the goods ship. A hold that is never taken ends by itself after some days.'], ['Paid is not the end', 'Money can still go back weeks later through a refund or a dispute. The states must allow it.']],
  hard: sketch({
    label: 'A payment service and a card company when the answer is lost',
    map: ['shop pay bank', '. db .'],
    tall: ['. shop .', 'db pay .', '. bank .'],
    boxes: { shop: 'client:Checkout', pay: 'service:Payments', bank: ['client:Card company', 'Has it charged the card or not?'], db: ['store:Our record', 'What we believe.'] },
    wires: 'shop-pay pay-bank pay-db',
    flows: [
      { name: 'Guess "failed"', steps: [
        ['Charge 500', 'The card company takes the money.', 'shop>pay>bank=500', 'bank ok 500 taken'],
        ['The answer gets lost', 'We see a timeout.', '!bank>pay=lost', 'pay wait timeout'],
        ['We write "failed"', 'That was a guess.', '!pay>db=failed | !pay>shop=failed', 'db bad failed'],
        ['The person tries again', 'And pays twice.', '!shop>pay>bank=500', 'bank bad 1,000 taken; shop bad very angry'],
      ] },
      { name: 'Guess "paid"', steps: [
        ['Charge 500', 'This time the request itself gets lost.', '!pay>bank=lost', 'bank - nothing taken'],
        ['We write "paid"', 'Also a guess.', '!pay>db=paid | pay>shop=paid', 'db bad paid; shop ok thinks so'],
        ['The parcel is sent', 'Nobody has paid for it.', '', 'pay bad 500 lost'],
      ] },
      { name: 'Ask', steps: [
        ['Write down the plan', 'With the key order-7.', 'shop>pay>db=processing', 'db wait processing'],
        ['Charge with the key', 'The answer gets lost again.', 'pay>bank=500, order-7 | !bank>pay=lost', 'bank ok 500 taken; pay wait timeout'],
        ['Say that we are checking', 'Honest, and it stops people from paying again.', '~pay>shop=checking', 'shop wait checking'],
        ['Ask about order-7', 'Or send the same charge again. With the same key it is not a new one.', 'pay>bank>pay=order-7?', 'bank ok yes, 500'],
        ['Now we know', 'One payment, one record, one parcel.', 'pay>db=paid | pay>shop=paid', 'db ok paid; shop ok paid; pay ok'],
      ] },
    ],
  }),
  options: [['Ask until you know', 'Always right in the end', 'Some payments stay open for minutes', 'Always, for money'], ['Guess "failed"', 'A quick answer', 'People pay twice', 'Never'], ['Guess "paid"', 'Happy customers', 'You give goods away', 'Never']],
  apis: [
    { verb: 'POST', path: '/v1/payments', title: 'Charge', why: 'The one call that must never happen twice.', via: ['Payment API', 'Payments', 'Card company'], ask: `Idempotency-Key: order-7-try-1

{
  "order_id": "o_7",
  "amount": 50000,         // paise
  "currency": "INR",
  "method_token": "pm_x1"  // not a card number
}`, get: `201 Created
{ "id": "pay_31", "status": "paid" }

202 Accepted
{ "id": "pay_31", "status": "processing" }`, rules: ['The same key with the same body returns the same payment.', 'The same key with another amount returns 422.', 'Card numbers never reach our servers. The browser swaps them for a token.'] },
    { verb: 'GET', path: '/v1/payments/{id}', title: 'Ask for the state', why: 'After a 202 or a lost connection.', via: ['Payment API', 'Payment data'], ask: 'GET /v1/payments/pay_31', get: `200 OK
{
  "id": "pay_31",
  "status": "paid",
  "amount": 50000,
  "refunded": 0
}`, rules: ['Reads the main database, not a copy that may be behind.'] },
    { verb: 'POST', path: '/v1/payments/{id}/capture', title: 'Capture', why: 'Take money that was only kept on the card, for example when the parcel ships.', via: ['Payment API', 'Payments', 'Card company'], ask: `Idempotency-Key: capture-o7-1

{ "amount": 45000 }`, get: `200 OK
{ "id": "pay_31", "status": "paid", "captured": 45000 }`, rules: ['Only from "authorized". Capturing less than was kept is allowed, more is not.', 'A hold ends by itself after some days, so capture in time or ask again.', 'The ledger rows are written at capture, not at the hold.'] },
    { verb: 'POST', path: '/v1/payments/{id}/refunds', title: 'Refund', why: 'A new movement, not a change of the old one.', via: ['Payment API', 'Payments', 'Ledger'], ask: `Idempotency-Key: refund-o7-1

{ "amount": 20000, "reason": "one item missing" }`, get: `202 Accepted
{ "id": "ref_4", "status": "processing" }`, rules: ['All refunds together may not be more than the payment. This is checked with the payment row locked.', 'It can take days to arrive, so say that.'] },
    { verb: 'POST', path: '/v1/webhooks/cards', title: 'The company calls us', why: 'The only way to hear about slow payments.', via: ['Webhooks', 'Payments'], ask: `Signature: t=...,v1=...

{ "event_id": "ev_9", "type": "charge.succeeded", "key": "order-7-try-1" }`, get: '200 OK', rules: ['Check the signature and the time before you read anything else.', 'Save event_id as unique, answer 200 quickly, then do the work.', 'Messages can come late, twice and in the wrong order.'] },
  ],
  tables: [
    { name: 'payments', cols: [['id', 'bigint', 'PK'], ['order_id', 'bigint'], ['key', 'text'], ['amount', 'bigint'], ['currency', 'text'], ['status', 'text'], ['updated_at', 'timestamp']], note: 'key is unique. status: created, processing, authorized, paid, failed, partly_refunded, refunded, disputed. Only moves the state machine allows.' },
    { name: 'ledger_entries', cols: [['id', 'bigint', 'PK'], ['movement_id', 'bigint'], ['account_id', 'bigint', 'accounts'], ['amount', 'bigint'], ['at', 'timestamp']], note: 'All rows with one movement_id add up to zero. Never updated, never deleted.' },
    { name: 'accounts', cols: [['id', 'bigint', 'PK'], ['name', 'text'], ['currency', 'text']], note: 'Customer money, seller 12, our fees, card company.' },
    { name: 'refunds', cols: [['id', 'bigint', 'PK'], ['payment_id', 'bigint', 'payments'], ['amount', 'bigint'], ['status', 'text']] },
    { name: 'disputes', cols: [['id', 'bigint', 'PK'], ['payment_id', 'bigint', 'payments'], ['amount', 'bigint'], ['reason', 'text'], ['status', 'text'], ['respond_by', 'timestamp']], note: 'A customer asked their bank for the money back. The bank takes it first, then we send proof before respond_by.' },
    { name: 'webhook_events', cols: [['event_id', 'text', 'PK'], ['body', 'json'], ['done_at', 'timestamp']], note: 'Saved first, handled after.' },
  ],
  stores: [['Postgres with a synchronous copy', 'Payments and ledger', 'Transactions, unique keys, and nothing lost when a machine dies'], ['Kafka through an outbox', 'Paid, refunded', 'Receipts and orders hear about it for sure'], ['Object storage that cannot be changed', 'Daily files, old webhooks', 'Proof for later'], ['Read copy', 'History and reports', 'Keeps heavy questions away from payments']],
  pitch: 'Each charge has an idempotency key, and I save it as "processing" before I call the card company with the same key. A timeout stays open: a job asks until we know. When it is paid, the state and two ledger rows are saved in one transaction, and an outbox tells the rest. Every night we compare our books with the file of the company, so anything that slipped through is found.',
  tradeoffs: [['Refuse when our database is down', 'Accept anyway', 'We lose some sales, never track of money'], ['A third state, "processing"', 'Only yes and no', 'Every screen must be able to show it'], ['Rows that are only added', 'A balance we overwrite', 'More rows, and balances must be added up or saved now and then'], ['A specialist keeps the cards', 'We keep them', 'A fee, but far fewer rules to follow']],
  how: [
    ['Start with one call', 'charge(card, 500), then save "paid". What if the program crashes between the two? The money is gone, and you do not know it.'],
    ['Write first, then call', 'Save the payment as "processing", then call the company. After a crash you see what was open.'],
    ['The user presses twice', 'An idempotency key for each attempt, used in your table and also sent to the company.'],
    ['The company does not answer', 'A timeout is not a no. Leave it at "processing" and ask again later: "what happened with key K?"'],
    ['Where is the money?', 'Keep a ledger: each payment is two rows, one minus and one plus, and the sum is always zero. Rows are never changed.'],
    ['Trust, but check', 'Each night compare your ledger with the file of the company. Differences go to a person.'],
  ],
  oops: [
    ['Treating a timeout as "failed"', 'The user pays again and is charged twice. Unknown is its own state.'],
    ['Keeping card numbers', 'Let a payment company collect them on its own form. You only keep a token. That saves you most of the strict rules.'],
    ['Saving money as 499.99 in a float', 'Use whole numbers in the smallest unit, plus the currency.'],
    ['Treating "paid" as the end', 'Refunds and disputes can take money back weeks later. Give them their own states and their own ledger rows.'],
  ],
  words: [
    ['Double-entry ledger', 'Every movement is written twice, out of one account and into another. The sum is always zero.'],
    ['Reconciliation', 'Comparing our books with those of the bank or card company, line by line.'],
    ['Payment service provider (PSP)', 'The company that talks to the card networks for us.'],
    ['Authorise and capture', 'First keep the amount on the card, later really take it.'],
    ['Idempotency key', 'A name for one attempt to pay. The same name never charges twice.'],
  ],
  quiz: [
    ['The card company did not answer. What is the state?', ['Processing, until we know', 'Failed', 'Paid'], 'Ask again with the same key. It will tell you what happened.'],
    ['A payment of 500 was wrong. How do you correct the ledger?', ['Add new rows that turn it around', 'Change the old row', 'Delete the old row'], 'So you can always see what happened and when.'],
    ['What finds a mistake that slipped through everything?', ['The nightly comparison with the file of the company', 'The cache', 'The load balancer'], 'Two independent books that must agree.'],
  ],
  remember: ['Save the plan, then call.', 'A timeout means unknown, not failed.', 'A ledger only grows, and is compared each night.'],
  questions: [
    ['How do you get a balance from a ledger quickly?', 'Save a balance per account in the same transaction as the new rows, or add up from the last nightly sum. The rows stay the truth, so the balance can always be checked.'],
    ['How do you pay sellers?', 'A nightly job adds up what each one has earned and is allowed to receive, writes a payout with a key such as seller-12-2027-01-04, and sends it. If it runs twice, the key stops the second.'],
    ['How would you switch between two card companies?', 'Choose before the first call and save the choice with the payment. Only a clear "no" allows trying the other one. After a timeout, stay and ask.'],
    ['What if the amount in their file is different?', 'Do not change the old rows. Put the difference on a "to check" account, so the books still add up, and let a person decide.'],
    ['A customer disputes a payment with their bank. What happens in your system?', 'The bank takes the money back first and tells us by webhook. Move the payment to "disputed", write ledger rows that take the money from the seller account and a fee, and collect proof such as the delivery record before the deadline. If we win, more rows give it back.'],
    ['A customer pays in dollars and the seller gets rupees. Where does the rate come from?', 'Quote a rate, lock it for a few minutes and save it with the payment. The ledger keeps both amounts with their currencies and a row for the exchange difference. Never work out a rate again later, because it will have moved.'],
    ['The same key arrives twice at the same moment. What stops a double charge?', 'The first request saves the key in a unique column before calling the bank. The second hits the unique key, sees that the first is still running, and gets 409 "still working". It must never call the bank itself.'],
    ['How much of PCI DSS do you have to follow?', 'As little as possible. If the card form comes from the card company and you only keep a token, card numbers never touch your servers, and most of the rules do not apply to you. Store the number yourself and every system it passes through is in scope.'],
    ['How do you test this?', 'With a fake card company that is slow, answers twice, or drops the answer after charging. Kill our server at every step and check that the books match at the end.'],
  ],
  pushback: [
    ['Payments grow 10 times. What breaks first?', 'The ledger rows of our own accounts, such as the fee account. Every payment adds to it and changes its balance, so it becomes a hot row. Split it into several sub-accounts and add them up for reports, or update its balance in batches from the rows.'],
    ['How do you move payments out of the old monolith without losing money?', 'Never in one step. First copy every write to the new ledger and compare balances every night. Then send a small share of new payments through the new service, while old ones finish in the old system. Keep reconciliation across both until they agree for weeks.'],
    ['Which numbers do you alert on?', 'Payments stuck in processing for more than a few minutes, the success rate per card company and per method, and differences from reconciliation, which must be zero or explained. A drop in success for one bank is often the first sign of trouble on their side.'],
    ['What do auditors and the law ask of you?', 'A ledger nobody can change, a record of who made every manual fix, card numbers kept out of your systems so PCI DSS covers less, and in India, payment data stored in India. Design for these from the first day, because adding them later is a rewrite.'],
  ],
  more: ['idempotency', 'transactions', 'outbox', 'saga'],
});
