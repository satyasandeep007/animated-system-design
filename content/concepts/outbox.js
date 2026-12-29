lesson({
  id: 'outbox', title: 'Outbox pattern', line: 'Save the data and send the event, or neither',
  idea: 'You cannot save to a database and a queue in one transaction. So save the event in the database too, and send it from there.',
  stage: sketch({
    label: 'An order and its event saved together, then sent to a queue',
    map: ['api orders .', '. outbox relay', '. . queue'],
    tall: ['api . orders', '. outbox .', 'relay . queue'],
    boxes: { api: 'service:Orders API', orders: ['store:orders table', 'The business data.'], outbox: ['store:outbox table', 'Events that must be sent, in the same database as the orders.'], relay: ['service:Relay', 'Reads new outbox rows and sends them. It can poll, or follow the change log of the database.'], queue: 'queue:Kafka' },
    wires: 'api-orders api-outbox outbox-relay relay-queue ?api-queue',
    flows: [
      { name: 'The problem', steps: [
        ['Save the order', 'This works.', 'api>orders=order 7', 'orders ok order 7'],
        ['Crash before sending', 'The order exists, but no email, no invoice, no delivery. Nobody will ever know.', '!api>queue=order 7 placed', 'api down crashed; queue bad nothing'],
        ['The other way round is no better', 'If you send first and the save fails, everyone hears about an order that does not exist.', '!api>queue=order 7 placed', 'api - ; orders bad no order; queue bad ghost event'],
      ] },
      { name: 'With an outbox', steps: [
        ['One transaction, two rows', 'The order and the event are saved together, or not at all.', 'api>orders=order 7 | api>outbox=event 7', 'orders ok order 7; outbox wait 1 to send'],
        ['Crash? No problem', 'The event is safe in the database and waits.', '', 'api down crashed; outbox wait 1 to send'],
        ['The relay sends it', 'It reads rows that are not sent yet.', 'outbox>relay>queue=event 7', 'queue ok event 7'],
        ['Then marks it as sent', 'If the relay dies before this, it sends the event again. Readers must handle repeats.', 'relay>outbox=sent', 'outbox ok all sent; api -'],
      ] },
    ],
  }),
  points: [
    ['Dual write', 'Writing to two systems with no shared transaction. One of them will fail one day.'],
    ['Polling relay', 'Every second: read unsent rows, send, mark. Easy to build.'],
    ['Change data capture', 'A tool such as Debezium follows the log of the database. Less delay and no polling load.'],
    ['Inbox', 'The same idea for the reader: save the message id in the same transaction as the work, and skip ids seen before.'],
  ],
  use: ['Every time a change in the database must cause an event', 'Keeping a search index or a cache in step', 'Steps of a saga'],
  avoid: ['Sending to the queue inside the transaction. A rollback cannot unsend it', 'Letting the outbox grow for ever. Delete sent rows', 'Thinking events now arrive exactly once'],
  say: 'When an order is saved, I write the event to an outbox table in the same transaction. A relay sends it to Kafka and marks it. The event can be sent twice but never lost, and consumers skip ids they have already handled.',
  code: { title: 'Both rows, one transaction', text: `BEGIN;
INSERT INTO orders (id, user_id, total) VALUES (7, 42, 1999);
INSERT INTO outbox (id, topic, key, body)
VALUES (gen_random_uuid(), 'orders', '7', '{"type":"placed","order":7}');
COMMIT;

-- The relay. SKIP LOCKED lets several relays work without clashing,
-- but then the order of events is no longer promised.
SELECT * FROM outbox WHERE sent_at IS NULL ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED;` },
  story: [
    ['✉️', 'Two things to do', 'You write a deal in your notebook and then post a letter about it. On the way to the post box you faint.'],
    ['📓', 'The notebook says one thing', 'The deal is written down, but nobody ever got the letter.'],
    ['📤', 'A tray on the desk', 'So you put the letter in a tray in the same moment you write the deal. A helper empties the tray every few minutes.'],
  ],
  link: 'The notebook is the database, the letter is the event, the tray is the outbox table and the helper is the relay.',
  why: 'A service often has to do two things: save data, and tell others by an event. These go to two systems, and no transaction covers both. If you crash in between, you have saved without telling, or told without saving. The outbox turns two writes into one.',
  how: [
    ['One transaction, two tables', 'Insert the order into orders and the event into outbox, then commit. Both are there or neither.'],
    ['A relay reads the outbox', 'A small program looks for rows that are not sent yet, in order.'],
    ['Send, then mark', 'It sends the event to Kafka and then marks the row as sent.'],
    ['It may send twice', 'If the relay crashes after sending and before marking, it sends again. So readers must ignore events they have already seen.'],
    ['Or read the log of the database', 'Tools such as Debezium read the change log and send new outbox rows by themselves, with little delay and no repeated queries.'],
  ],
  example: ['What if it crashes here?', ['Before the commit: no order, no event. Fine.', 'After the commit, before sending: the row waits in the outbox. The relay sends it later.', 'After sending, before marking: the event goes out twice. Readers skip the second by its id.', 'Kafka is down for an hour: orders still work and events wait.', 'In no case is an order saved and forgotten.']],
  real: [
    ['Orders and payments', 'Where "saved but nobody was told" means an unhappy customer.'],
    ['Keeping copies fresh', 'Search index and cache follow the database through these events.'],
    ['Debezium', 'The best known tool for change data capture.'],
  ],
  words: [
    ['Dual write', 'Writing to two systems without one transaction over both.'],
    ['Relay', 'The program that carries events from the table to the queue.'],
    ['Change data capture (CDC)', 'Reading the change log of a database as a stream of events.'],
    ['Inbox table', 'The other side: a list of events already handled.'],
  ],
  oops: [
    ['Send the event first, then save', 'If saving fails, others act on an order that does not exist.'],
    ['"With an outbox events come exactly once"', 'They come at least once. The reader still has to handle repeats.'],
  ],
  quiz: [
    ['Why does the outbox row sit in the same database as the order?', ['So one transaction can cover both', 'To save money', 'Because Kafka cannot store orders'], 'That is the whole trick.'],
    ['The relay is down for ten minutes. What do customers notice?', ['Orders work, mails come later', 'Orders fail', 'Orders are lost'], 'Rows wait in the table until the relay is back.'],
    ['What must the reader of events do?', ['Skip events it has already handled', 'Ask the database each time', 'Answer the sender'], 'The relay may send the same event again.'],
  ],
  remember: ['Saving and sending are two systems, so one can fail.', 'Write the event into your own database first.', 'Events may repeat. Readers must cope.'],
  questions: [
    ['Why not a transaction across the database and the queue?', 'Two-phase commit exists, but it is slow, blocks when the coordinator dies, and most queues do not support it.'],
    ['How do you keep the order of events?', 'Send events of one key one after another, with that key as the partition key. One relay per group of keys is the easy way.'],
  ],
  more: ['queues', 'idempotency', 'saga', 'cqrs'],
});
