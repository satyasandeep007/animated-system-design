lesson({
  id: 'message-broker', title: 'Message broker', line: 'A small Kafka in memory',
  idea: 'Messages stay in a list. Each group only remembers how far it has read.',
  stage: sketch({
    label: 'A topic with messages and two groups reading at their own speed',
    map: ['prod topic email', '. offsets stats'],
    boxes: { prod: 'client:Order service', topic: ['cells:Topic: orders =', 'Only grows at the end. Reading removes nothing.'], offsets: ['cells:Bookmarks = E:0 S:0', 'One number per group. It moves only after the work is confirmed.'], email: 'service:Email group', stats: 'service:Stats group' },
    wires: 'prod-topic topic-email topic-stats ?email-offsets ?stats-offsets',
    flows: [{ name: 'Publish and read', steps: [
      ['Three orders', 'Added at the end.', 'prod>topic=a, b, c', 'topic = a b c'],
      ['Email reads a', 'The bookmark is at 0, so it gets the first one.', 'topic>email=a', 'email wait on a; topic = ~a b c'],
      ['It confirms', 'Now the bookmark moves to 1.', 'email>offsets=done', 'offsets = *E:1 S:0; email ok; topic = a b c'],
      ['Email reads b and crashes', 'No confirmation, so the bookmark stays.', '!topic>email=b', 'email down crashed; topic = a !b c'],
      ['After a restart it gets b again', 'At least once. That is why handlers must be safe to repeat.', 'topic>email=b again', 'email ok; topic = a ~b c'],
      ['Stats starts today', 'Its bookmark is at 0, so it reads everything from the start.', 'topic>stats=a, b, c', 'stats ok all 3; offsets = E:1 *S:3; topic = a b c'],
    ] }],
  }),
  needs: ['Publish to a topic', 'Every group gets every message', 'Inside a group, each message goes to one member', 'No confirmation means the message comes again', 'A group can go back and read again'],
  ask: ['Must order be kept?', 'How long do messages stay?', 'Push to readers, or do they ask?', 'What about messages that always fail?'],
  classes: [
    ['Broker', 'class', ['topics: Map'], ['publish(topic, key, value)', 'poll(topic, group)', 'commit(...)', 'seek(...)'], ''],
    ['Topic', 'class', ['partitions'], ['add(key, value)'], 'The same key always goes to the same partition, so its order is kept.'],
    ['Offsets', 'Map', ['group + partition to number'], [], 'All the memory a group needs.'],
  ],
  why: [
    ['Readers ask for messages', 'A slow reader just asks less often. With push, the broker would have to know how fast each one is.'],
    ['One number per group', 'Going back in time is only setting that number.'],
    ['Partitions', 'Order inside a partition, and work side by side between them.'],
  ],
  code: { text: `type Message = { partition: number; offset: number; value: string };

class Broker {
  private topics = new Map<string, string[][]>();
  private offsets = new Map<string, number>();

  create(topic: string, partitions: number) { this.topics.set(topic, Array.from({ length: partitions }, () => [])); }

  publish(topic: string, key: string, value: string) {
    const parts = this.partsOf(topic);
    let h = 0;
    for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    parts[h % parts.length].push(value);                 // same key, same partition, same order
  }
  poll(topic: string, group: string): Message | null {   // the next one not confirmed yet
    const parts = this.partsOf(topic);
    for (let p = 0; p < parts.length; p++) {
      const offset = this.offsets.get(this.id(topic, group, p)) ?? 0;
      if (offset < parts[p].length) return { partition: p, offset, value: parts[p][offset] };
    }
    return null;
  }
  commit(topic: string, group: string, m: Message) { this.offsets.set(this.id(topic, group, m.partition), m.offset + 1); }
  seek(topic: string, group: string, partition: number, offset: number) { this.offsets.set(this.id(topic, group, partition), offset); }

  private id(...parts: (string | number)[]) { return parts.join('/'); }
  private partsOf(topic: string) { const t = this.topics.get(topic); if (!t) throw new Error('No topic ' + topic); return t; }
}

const broker = new Broker();
broker.create('orders', 1);
['a', 'b', 'c'].forEach(v => broker.publish('orders', 'order-7', v));

const read = (group: string, confirm = true) => {
  const m = broker.poll('orders', group);
  if (m && confirm) broker.commit('orders', group, m);
  return m?.value ?? 'nothing';
};
console.log('email:', read('email'), read('email', false), read('email'), '(b came twice)');
console.log('stats:', read('stats'), read('stats'), read('stats'), read('stats'));
broker.seek('orders', 'stats', 0, 0);
console.log('stats again:', read('stats'));`, out: `email: a b b (b came twice)
stats: a b c nothing
stats again: a` },
  how: [
    ['Start with a list', 'A topic is a list and publish adds at the end. Nothing is ever taken out by a reader.'],
    ['Give each group a bookmark', 'Group "mail" is at 5, group "stats" at 2. poll reads from the bookmark. So each group sees everything at its own speed.'],
    ['Move the bookmark only after the work', 'commit(6) says "done up to here". A crash before it means the same message comes again: at least once.'],
    ['Split the list', 'One list is read in one place only. Several partitions can be read side by side. The key chooses the partition, so the messages of one key stay in order.'],
    ['Clean up', 'Drop messages after some days. A group that was away longer has to continue at the oldest one that is left.'],
  ],
  oops: [
    ['Deleting a message once it is read', 'The next group would miss it. The bookmark moves, and the messages stay.'],
    ['Committing before the work', 'If it crashes, the message is lost for good. Work first, then commit.'],
    ['One bad message blocks everything', 'After some tries put it in a side topic and go on.'],
  ],
  quiz: [
    ['Two groups read one topic with 10 messages. How many does each get?', ['10', '5', 'It depends on the speed'], 'Each group has its own bookmark.'],
    ['A reader crashes after the work and before the commit. What happens?', ['The message comes again', 'It is lost', 'The topic stops'], 'So the work must be safe to repeat.'],
    ['How can a group read yesterday again?', ['Set its bookmark back', 'Ask the sender', 'It cannot'], 'seek() only changes one number.'],
  ],
  remember: ['A log plus a bookmark for each group.', 'Work first, then commit.', 'The key keeps the order.'],
  questions: [
    ['How do two members of one group share the work?', 'Give each partition to exactly one member. When a member joins or leaves, hand the partitions out again. The code here has one member per group.'],
    ['What about a message that always fails?', 'Count the tries. After five, copy it to a "failed" topic, move the bookmark and tell someone.'],
    ['How do you stop memory from growing?', 'Delete old messages by age or size and remember the first offset that still exists. Real brokers write to files and delete whole files.'],
  ],
  more: ['pub-sub', 'queues', 'observer', 'producer-consumer'],
});
