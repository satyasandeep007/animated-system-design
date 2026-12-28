lesson({
  id: 'pub-sub', title: 'Pub/sub and Kafka', line: 'Announce it once, let anyone listen',
  idea: 'The sender says what happened and does not know who cares. New listeners can join without changing the sender.',
  stage: sketch({
    label: 'An order event written to partitions and read by two groups',
    map: ['. p0 email', 'orders p1 .', '. p2 stats'],
    tall: ['. orders .', 'p0 p1 p2', 'email . stats'],
    boxes: { orders: ['service:Orders', 'Writes "order placed". It does not know about email or statistics.'], p0: ['cells:Partition 0 =', 'An ordered list that only grows. Messages with the same key always land in the same partition.'], p1: 'cells:Partition 1 =', p2: 'cells:Partition 2 =', email: ['service:Email group', 'A group of copies that share the partitions. Each message is handled by one of them.'], stats: ['service:Stats group', 'Another group with its own place in the list.'] },
    wires: 'orders-p0 orders-p1 orders-p2 p0-email p1-email p2-email p0-stats p1-stats p2-stats',
    flows: [
      { name: 'One event, many readers', steps: [
        ['Order 7 is placed', 'The order id is the key. Its hash picks partition 1.', 'orders>p1=7 placed', 'p1 = 7a'],
        ['Email reads it', 'Reading does not remove it.', 'p1>email=7 placed', 'email ok sent; p1 = 7a'],
        ['Stats reads it too', 'In its own time, from its own position.', 'p1>stats=7 placed', 'stats ok counted'],
      ] },
      { name: 'Order is kept per key', steps: [
        ['Three events of order 7', 'Placed, paid, shipped. Same key, same partition, same order.', 'orders>p1=7a 7b 7c', 'p1 = 7a 7b 7c'],
        ['Other orders go elsewhere', 'More partitions means more work at the same time.', 'orders>p0=4a | orders>p2=9a', 'p0 = 4a; p2 = 9a'],
        ['Between partitions there is no order', '9a may be read before 7a, and that is fine because they are different orders.', 'p2>stats=9a | p1>stats=7a', 'stats ok'],
      ] },
      { name: 'Replay', steps: [
        ['Stats had a bug', 'It counted wrong for two days.', '', 'p0 = 4a 4b; p1 = 7a 7b 7c; p2 = 9a; stats bad wrong totals'],
        ['Go back and read again', 'The messages are still there. Move the bookmark to two days ago.', '~p0>stats=again | ~p1>stats=again | ~p2>stats=again', 'stats wait recounting'],
        ['Email is not affected', 'Each group has its own bookmark, called an offset.', '', 'stats ok fixed; email ok untouched'],
      ] },
    ],
  }),
  points: [
    ['Topic', 'A named stream of events, such as "orders".'],
    ['Partition', 'A piece of a topic. The number of partitions limits how many copies of one group can work at once.'],
    ['Consumer group', 'Copies that share the work. Every group gets all messages, and one copy in it handles each.'],
    ['Offset', 'A bookmark. Save it after the work is done, or a crash will skip messages.'],
  ],
  use: ['Several systems react to the same event', 'You want to replay history', 'A steady, very high flow of events'],
  avoid: ['One key for everything. All messages would go to one partition', 'Using events to ask a question and wait for the answer', 'Changing the shape of an event without thinking of old readers'],
  say: 'The order service publishes "order placed" to a topic, keyed by order id, so events of one order stay in order. Email, search and analytics are separate consumer groups. I can add a new one next year and replay the past into it.',
  questions: [
    ['How is pub/sub different from a queue?', 'In a queue one worker takes the message. In pub/sub every group gets its own copy.'],
    ['What is consumer lag?', 'How far a group is behind the newest message. If it keeps growing, add copies up to the number of partitions, or make each message cheaper.'],
    ['What happens when a consumer dies?', 'Its partitions are given to the others in the group. They start at the last saved offset, so a few messages may be handled twice.'],
    ['Can I add partitions later?', 'Yes, but keys may then map to a different partition, so order for a key can break at that moment. Start with some spare.'],
  ],
  more: ['queues', 'outbox', 'cqrs', 'observer'],
});
