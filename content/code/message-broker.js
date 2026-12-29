lesson({
  id: 'message-broker', title: 'Message broker', line: 'A small Kafka in memory',
  idea: 'Messages stay in a list. Each group only remembers how far it has read.',
  stage: sketch({
    label: 'A topic with messages and two groups reading at their own speed',
    map: ['prod topic email', '. offsets stats'],
    boxes: { prod: 'client:Order service', topic: ['cells:Topic: orders =', 'Only grows at the end. Reading removes nothing.'], offsets: ['cells:Bookmarks = E:0 S:0', 'One number per consumer group. It moves only after the work is confirmed.'], email: 'service:Email group', stats: 'service:Stats group' },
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
    ['Broker', 'class', ['topics: Map', 'offsets: Map'], ['create(topic, partitions)', 'publish(topic, key, value)', 'poll(topic, group)', 'commit(...)', 'seek(...)'], ''],
    ['Topic', 'Map entry', ['name to partitions', 'a partition is a list of messages'], [], 'The same key always goes to the same partition, so its order is kept.'],
    ['Offsets', 'Map', ['group + partition to number'], [], 'All the memory a group needs.'],
  ],
  why: [
    ['Readers ask for messages', 'A slow reader just asks less often. With push, the broker would have to know how fast each one is.'],
    ['One number per group', 'Going back in time is only setting that number.'],
    ['Partitions', 'Order inside a partition, and work side by side between them.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Programs send messages, others read them. I ask the main question: may a message arrive twice? Yes, but it must never be lost.'],
      ['Messages stay', 'In a simple queue a message is gone after reading. Here it stays, and each reader remembers how far it has read. So many can read the same.'],
      ['The parts of a topic', 'A topic has several lists, called partitions. Many readers can work side by side, each on its own list.'],
      ['Send a message', 'The key decides the partition. So all messages of one order stay in one list, and in the right order.'],
      ['Read a message', 'Give the next one this group has not confirmed. Reading alone changes nothing.'],
      ['Confirm it', 'Only now the group moves on. If the reader crashed before this, it gets the same message again.'],
      ['Read again', 'A group can go back to any place. That is useful after a bug.'],
      ['Try it', 'The email reader forgets to confirm b once, so it sees b twice. The statistics reader is not disturbed by that.'],
    ],
    text: `//@ 1
// Problem: a message broker
// Programs publish messages to a topic. Groups of readers each get all of them, in
// order.
// No message is lost, but one may arrive twice.

//@ 2 ts
// The offset is the place in the list. It never changes.
type Message = { partition: number; offset: number; value: string };

//@ 2 js
// A message is { partition, offset, value }.
// The offset is the place in the list. It never changes.

//@ 1
// Keeps all messages and remembers how far each group has read.
class Broker {
//@ 1-1

//@ 2
  private topics: Map<string, string[][]>;
  private offsets: Map<string, number>;

  constructor() {
    this.topics = new Map();  // topic to partitions
    this.offsets = new Map(); // how far a group has read
  }

//@ 3
  // Make a topic with some empty partitions.
  create(topic: string, partitionCount: number) {
    const partitions: string[][] = [];
    for (let i = 0; i < partitionCount; i++) {
      partitions.push([]);
    }
    this.topics.set(topic, partitions);
  }

//@ 4
  // The same key always goes to the same partition, so its order is kept.
  publish(topic: string, key: string, value: string) {
    const partitions = this.getPartitions(topic);
    const index = this.hash(key) % partitions.length;
    partitions[index].push(value);
  }

//@ 5
  // The next message this group has not confirmed yet. Reading changes nothing.
  poll(topic: string, group: string): Message | null {
    const partitions = this.getPartitions(topic);

    for (let partition = 0; partition < partitions.length; partition++) {
      const messages = partitions[partition];
      const offset = this.offsets.get(this.offsetKey(topic, group, partition)) || 0;

      if (offset < messages.length) {
        return { partition, offset, value: messages[offset] };
      }
    }

    return null;
  }

//@ 6
  // "I am done with this one": the group moves on.
  commit(topic: string, group: string, message: Message) {
    const key = this.offsetKey(topic, group, message.partition);
    this.offsets.set(key, message.offset + 1);
  }

//@ 7
  // Go to a place in the list, back or forward.
  seek(topic: string, group: string, partition: number, offset: number) {
    this.offsets.set(this.offsetKey(topic, group, partition), offset);
  }

//@ 5
  // One name for topic, group and partition together.
  private offsetKey(topic: string, group: string, partition: number) {
    return \`\${topic}/\${group}/\${partition}\`;
  }

//@ 4
  // Turn a key into a number. The same key always gives the same number.
  private hash(key: string) {
    let hash = 0;
    for (const letter of key) {
      hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
    }
    return hash;
  }

//@ 3
  // All partitions of a topic, or a clear error.
  private getPartitions(topic: string) {
    const partitions = this.topics.get(topic);
    if (!partitions) throw new Error(\`No topic \${topic}\`);
    return partitions;
  }
//@ 1
}
//@ 8

const broker = new Broker();
broker.create("orders", 1);

broker.publish("orders", "order-7", "a");
broker.publish("orders", "order-7", "b");
broker.publish("orders", "order-7", "c");

// Read one message and confirm it. Without the commit it is as if the reader crashed.
const read = (group: string, commit = true) => {
  const message = broker.poll("orders", group);
  if (!message) return "nothing";

  if (commit) broker.commit("orders", group, message);
  return message.value;
};

console.log("email:", read("email"));
console.log("email:", read("email", false)); // crashed before the commit
console.log("email:", read("email"));        // so b comes again

console.log("stats:", read("stats"), read("stats"), read("stats"), read("stats"));
broker.seek("orders", "stats", 0, 0); // back to the start
console.log("stats again:", read("stats"));`, out: `email: a
email: b
email: b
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
  words: [
    ['Consumer group', 'Readers who share the work. Each message goes to one of them.'],
    ['Partition', 'One part of a topic. The order is kept only inside it.'],
    ['Offset', 'The place of a message in its partition.'],
    ['Commit', 'Saving how far the group has read.'],
    ['At-least-once delivery', 'No message is lost, but one can arrive twice.'],
    ['Retention', 'How long messages are kept.'],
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
