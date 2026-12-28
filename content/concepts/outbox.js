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
  questions: [
    ['Why not a transaction across the database and the queue?', 'Two-phase commit exists, but it is slow, blocks when the coordinator dies, and most queues do not support it.'],
    ['How do you keep the order of events?', 'Send events of one key one after another, with that key as the partition key. One relay per group of keys is the easy way.'],
  ],
  more: ['queues', 'idempotency', 'saga', 'cqrs'],
});
