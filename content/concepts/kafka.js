lesson({
  id: 'kafka', title: 'Kafka partitions and consumers', line: 'Order per key, many readers, and what happens when a reader dies',
  idea: 'A topic is split into partitions. Each partition is an ordered log, and in a consumer group each partition is read by one consumer at a time. Choose the key well and you get order where you need it and speed everywhere else.',
  stage: sketch({
    label: 'A topic with three partitions read by a consumer group',
    map: ['prod p0 c1', '. p1 c2', '. p2 .'],
    tall: ['prod . .', 'p0 p1 p2', 'c1 . c2'],
    boxes: { prod: ['service:Producer', 'Sends events with a key, here the account id.'], p0: ['cells:Partition 0 = a7 a7 a7', ''], p1: ['cells:Partition 1 = b3 b3', ''], p2: ['cells:Partition 2 = c9', ''], c1: ['service:Consumer 1', 'Reads partitions 0 and 2.'], c2: ['service:Consumer 2', 'Reads partition 1.'] },
    wires: 'prod-p0 prod-p1 prod-p2 p0-c1 p1-c2 p2-c1',
    flows: [
      { name: 'Keys and order', steps: [
        ['Same key, same partition', 'All events of account a7 go to partition 0, so they stay in order.', 'prod>p0=a7 debit', 'p0 = a7 a7 a7 a7'],
        ['Different keys spread out', 'b3 goes to partition 1 and is read in parallel.', 'prod>p1=b3 credit', 'p1 = b3 b3 b3'],
        ['One reader per partition', 'Consumer 1 reads partition 0 in order and saves its offset after each batch.', 'p0>c1=a7 events', 'c1 ok offset 4'],
      ] },
      { name: 'A consumer dies', steps: [
        ['Consumer 1 stops', 'It misses its heartbeats.', '!p0>c1=no heartbeat', 'c1 down'],
        ['Rebalance', 'The group gives partitions 0 and 2 to consumer 2.', 'p0>c2=take over | p2>c2=take over', 'c2 wait rebalancing'],
        ['Start from the last saved offset', 'Events after it are read again, so some are handled twice.', 'p0>c2=from offset 3', 'c2 ok 1 repeat'],
      ] },
    ],
  }),
  points: [
    ['Order is per partition only', 'Across partitions there is no order. Pick a key so that things that must stay in order share a partition.'],
    ['Partitions cap parallel readers', 'A group with 12 partitions can use at most 12 consumers. Plan partitions for future load.'],
    ['Offsets are your bookmark', 'Commit after the work is done. Commit before, and a crash loses messages. Commit after, and a crash repeats some.'],
    ['Rebalances cause repeats and pauses', 'When consumers join or leave, partitions move, and the last uncommitted events are read again.'],
    ['Hot keys make hot partitions', 'One very busy key fills one partition while others idle.'],
  ],
  use: ['Events that many services read, each at its own pace', 'Ordered streams per key, like per account or per order', 'Replaying history after a bug, from an older offset'],
  avoid: ['Work queues where each job is independent and needs retries per job. A plain queue is simpler', 'Global order across everything. That needs one partition and gives up scale', 'Changing the partition count on a live keyed topic without a plan. Keys move to other partitions'],
  say: 'I key events by account id, so each account\'s events are in order on one partition, and different accounts are processed in parallel. Consumers in a group commit offsets after the work, so a crash or rebalance repeats a few events, which the inbox table handles. Poison messages go to a dead letter topic after a few tries, so one bad event does not block its partition.',
  code: { title: 'Consumer settings that matter', text: `enable.auto.commit=false     # commit offsets yourself, after the work
max.poll.records=100         # a batch small enough to finish in time
max.poll.interval.ms=300000  # longer work than this triggers a rebalance
isolation.level=read_committed
# producer side
acks=all                     # wait until all in-sync copies have it
enable.idempotence=true      # no duplicates from producer retries` },
  story: [
    ['🏦', 'Bank counters', 'A bank has several counters. Each customer always goes to the same counter, chosen by their account number.'],
    ['🧾', 'In order at each counter', 'At one counter, your deposit is handled before your withdrawal, because they stand in one line.'],
    ['🪑', 'A clerk goes home', 'When a clerk leaves, another takes over their line and starts from the last slip that was stamped as done.'],
  ],
  link: 'The counters are partitions, the account number is the key, the clerks are consumers in a group, and the stamped slip is the committed offset.',
  why: 'One queue with one reader is ordered but slow. Many readers on one queue are fast but lose order. Partitions give both: order inside each partition, and many partitions read in parallel. Most Kafka questions in interviews come down to keys, partitions, offsets and rebalances.',
  how: [
    ['Producer picks a partition by key', 'A hash of the key decides the partition, so the same key always lands in the same place.'],
    ['Each partition is a log', 'Events are appended and kept for days, whether read or not.'],
    ['A group shares the partitions', 'Each partition goes to one consumer in the group. Another group reads everything again, on its own.'],
    ['Consumers commit offsets', 'After handling a batch, the consumer saves how far it got.'],
    ['Rebalance on change', 'When a consumer joins or dies, partitions are handed out again, and reading starts at the last committed offset.'],
  ],
  example: ['A payment stream with 12 partitions', ['Key: account id. All events of one account stay in order.', 'Three consumers read 4 partitions each.', 'Load grows. Add consumers up to 12. A 13th would sit idle.', 'One merchant sends 40% of events. Its partition lags. Split that merchant\'s key, for example by adding a small bucket number, if its events need not be in order.', 'A bug corrupted a day of results. Fix it and replay from the offset of that morning.']],
  real: [
    ['Event backbones', 'Orders, payments and user events shared by many services.'],
    ['Change data capture', 'Database changes streamed into topics.'],
    ['Stream processing', 'Windows, joins and counts over topics.'],
  ],
  words: [
    ['Partition', 'One ordered log inside a topic.'],
    ['Consumer group', 'A set of consumers that share the partitions of a topic.'],
    ['Offset', 'The position of an event in its partition, and the bookmark a group saves.'],
    ['Rebalance', 'Handing partitions out again when the group changes.'],
    ['Consumer lag', 'How far a group is behind the newest event.'],
  ],
  oops: [
    ['Committing the offset before the work', 'A crash after the commit loses the message.'],
    ['Expecting order across partitions', 'Only events with the same key keep their order.'],
    ['One poison message retried for ever', 'It blocks its whole partition. Retry a few times, then send it to a dead letter topic.'],
  ],
  quiz: [
    ['How do you keep all events of one account in order?', ['Use the account id as the key', 'Use one consumer for everything', 'Sort them in the consumer'], 'Same key, same partition, same order.'],
    ['A group has 6 partitions and 10 consumers. How many do work?', ['6', '10', '16'], 'One partition goes to one consumer at a time.'],
    ['A consumer crashes after the work but before the commit. What happens?', ['Those events are read again', 'They are lost', 'Kafka rolls back the work'], 'At least once. The consumer must handle repeats.'],
  ],
  remember: ['Order per key, through partitions.', 'Commit offsets after the work, and expect repeats.', 'Partitions limit how many consumers can help.'],
  questions: [
    ['How many partitions should a topic have?', 'Enough for the consumers you expect at peak, with room to grow, for example 2 to 3 times today\'s need. Too many costs memory and slows recovery.'],
    ['What is exactly-once in Kafka?', 'Idempotent producers plus transactions make "read, process, write to Kafka" exactly once inside Kafka. A write to your own database still needs an inbox or idempotent writes.'],
    ['Kafka or a simple queue?', 'Kafka for many readers, replay and order per key. A queue with per-message acks, delays and dead letters for independent jobs.'],
  ],
  more: ['pub-sub', 'queues', 'inbox', 'stream-processing'],
});
