lesson({
  id: 'inbox', title: 'Inbox pattern', line: 'Handle each message once, even when it arrives three times',
  idea: 'Queues deliver at least once, so a reader will see repeats. Save the message id in the same transaction as the work, and skip any id you have already saved.',
  stage: sketch({
    label: 'A consumer that saves message ids together with its work',
    map: ['queue consumer data', '. inbox .'],
    tall: ['queue consumer', 'inbox data'],
    boxes: { queue: ['queue:Kafka', 'Sends "payment 31 paid", maybe more than once.'], consumer: ['service:Orders consumer', 'Marks the order as paid.'], data: ['store:orders table', 'The business data.'], inbox: ['store:inbox table', 'Ids of messages already handled, in the same database.'] },
    wires: 'queue-consumer consumer-data consumer-inbox',
    flows: [
      { name: 'Without an inbox', steps: [
        ['Message ev_9 arrives', '"Payment 31 paid, add 500 to the seller."', 'queue>consumer=ev_9', 'consumer wait'],
        ['Do the work', 'Seller balance plus 500.', 'consumer>data=+500', 'data ok 500'],
        ['Crash before the offset is saved', 'Kafka thinks the message was not handled.', '!consumer>queue=commit offset', 'consumer down'],
        ['It comes again', 'Plus 500 again. The seller got 1,000 for one sale.', '!queue>consumer>data=ev_9 again', 'data bad 1,000'],
      ] },
      { name: 'With an inbox', steps: [
        ['Message ev_9 arrives', 'Same message.', 'queue>consumer=ev_9', 'consumer wait'],
        ['One transaction', 'Insert ev_9 into inbox, and add 500. Both or neither.', 'consumer>inbox=ev_9 | consumer>data=+500', 'inbox ok ev_9; data ok 500'],
        ['Crash, and it comes again', 'The insert of ev_9 hits the unique key, so the transaction stops before any work.', 'queue>consumer>inbox=ev_9 again', 'inbox ok seen; data ok still 500'],
        ['Skip and move on', 'Commit the offset. Nothing changed twice.', 'consumer>queue=commit', 'consumer ok'],
      ] },
    ],
  }),
  points: [
    ['At least once is normal', 'Brokers redeliver after crashes, timeouts and rebalances. Plan for repeats, not against them.'],
    ['Same transaction', 'The inbox row and the work must commit together. Saving the id first and working later just moves the gap.'],
    ['A unique key does the check', 'Insert the id and let the database refuse a repeat. A SELECT first leaves a race between two consumers.'],
    ['Clean up old ids', 'Keep ids for longer than any redelivery can happen, for example 7 days, then delete them.'],
  ],
  use: ['A message changes money, stock or anything you cannot do twice', 'Webhooks you receive, using the sender\'s event id', 'Any consumer whose work is not naturally idempotent'],
  avoid: ['Work that is already safe to repeat, like "set status to paid"', 'Keeping ids in Redis while the work is in SQL. They can disagree after a crash', 'Using the offset as the id. It changes if the message is sent again by the producer'],
  say: 'The broker delivers at least once, so my consumer inserts the message id into an inbox table in the same transaction as the work. A repeat hits the unique key and is skipped. Together with an outbox on the sending side, every event is sent at least once and handled exactly once.',
  code: { title: 'Inbox and work in one transaction', text: `BEGIN;
-- Stops here with a unique violation if ev_9 was handled before
INSERT INTO inbox (message_id, handled_at) VALUES ('ev_9', now());
UPDATE balances SET amount = amount + 50000 WHERE account_id = 12;
COMMIT;

-- Old ids are deleted later, after any redelivery could happen
DELETE FROM inbox WHERE handled_at < now() - interval '7 days';` },
  story: [
    ['📬', 'Letters come twice', 'The post office sometimes delivers the same letter again, because it was not sure the first one arrived.'],
    ['💸', 'Paying twice', 'One letter says "pay the plumber 500". If you pay each time it arrives, you pay 1,000.'],
    ['🗂️', 'A list of letters done', 'So you write each letter\'s number in a book at the same moment you pay. A letter whose number is in the book goes in the bin.'],
  ],
  link: 'The letters are messages, the number is the message id, and the book is the inbox table, kept next to the data it protects.',
  why: 'Queues and webhooks promise "at least once". After a crash, a timeout or a rebalance, the same message comes again. If handling it changes money or stock, a repeat does real damage. The inbox turns "at least once" delivery into "once" handling.',
  how: [
    ['Every message carries an id', 'Made by the sender, stable across retries. An event id, not the queue offset.'],
    ['Start a transaction', 'In the same database as the data the message changes.'],
    ['Insert the id first', 'If it is already there, the unique key fails and you skip the message.'],
    ['Do the work and commit', 'The id and the change are saved together, or neither is.'],
    ['Then acknowledge', 'Commit the offset or ack the message. A crash before this only causes a repeat, which the inbox catches.'],
  ],
  example: ['What if it crashes here?', ['Before the commit: nothing saved, the message comes again and is handled once.', 'After the commit, before the ack: the message comes again, the id is found, it is skipped.', 'Two consumers get it at once: one insert wins, the other hits the unique key.', 'A week later the id is deleted, long after any redelivery.']],
  real: [
    ['Payment and wallet consumers', 'Crediting a balance twice is the classic bug this prevents.'],
    ['Receiving webhooks', 'Providers send the same event again when your answer is slow.'],
    ['Outbox plus inbox', 'Together they give exactly-once effects across services, without a distributed transaction.'],
  ],
  words: [
    ['Inbox table', 'A table of message ids already handled, written in the same transaction as the work.'],
    ['At-least-once delivery', 'Every message arrives, sometimes more than once.'],
    ['Exactly-once processing', 'The effect happens once, even if the message arrives many times.'],
    ['Idempotent consumer', 'A reader that gives the same result however many times it sees a message.'],
  ],
  oops: [
    ['Checking with SELECT, then inserting', 'Two consumers both see "not there". Insert and let the unique key decide.'],
    ['Saving the id after the work, in another transaction', 'A crash in between handles the message twice.'],
    ['"Our queue has exactly once, so we are safe"', 'That covers the broker, not your database write. Your side still needs it.'],
  ],
  quiz: [
    ['Why must the inbox row be in the same transaction as the work?', ['So both are saved or neither is', 'It is faster', 'The queue needs it'], 'Otherwise a crash between them breaks the promise.'],
    ['Which id should you store?', ['The event id the sender made', 'The queue offset', 'The time it arrived'], 'The offset changes if the producer sends the event again.'],
    ['When is an inbox not needed?', ['When the work is already safe to repeat', 'When the queue is fast', 'Never'], '"Set status to paid" twice is still paid.'],
  ],
  remember: ['Messages repeat. Plan for it.', 'Insert the id and do the work in one transaction.', 'Outbox to send, inbox to receive.'],
  questions: [
    ['How long do you keep inbox ids?', 'Longer than the longest time a message can be redelivered, plus a margin. With a 7-day log, keep ids for 8 days.'],
    ['The work calls another service, not your database. What then?', 'Pass the message id on as that service\'s idempotency key, so the other side does the dedupe.'],
    ['How big does the inbox get?', 'One small row per message for a week. Partition it by day and drop old days instead of deleting rows.'],
  ],
  more: ['outbox', 'idempotency', 'queues', 'kafka'],
});
