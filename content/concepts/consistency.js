lesson({
  id: 'consistency', title: 'Consistency models', line: 'How old may an answer be?',
  idea: 'Strong consistency always shows the latest write. Eventual consistency gets there soon. In between are useful promises for one user.',
  stage: sketch({
    label: 'A writer and a reader with three copies of the data',
    map: ['. n1 .', 'writer n2 reader', '. n3 .'],
    boxes: { writer: 'client:Writer', reader: 'client:Reader', n1: ['store:Copy 1', 'Each copy holds the value and a version number.'], n2: 'store:Copy 2', n3: 'store:Copy 3' },
    wires: 'writer-n1 writer-n2 writer-n3 n1-reader n2-reader n3-reader',
    flows: [
      { name: 'Eventual', steps: [
        ['Write to one copy', 'It answers at once and tells the others later.', 'writer>n1=v2', 'n1 ok v2; n2 - v1; n3 - v1'],
        ['A reader asks another copy', 'It gets the old value. Not an error, only late.', '~reader>n3>reader=v1', 'reader wait saw v1'],
        ['The copies catch up', 'If the writes stop, all copies end up equal. That is the whole promise.', 'n1>n2=v2 | n1>n3=v2', 'n2 ok v2; n3 ok v2'],
        ['Now everyone sees v2', 'Usually this takes milliseconds, sometimes seconds.', 'reader>n3>reader=v2', 'reader ok saw v2'],
      ] },
      { name: 'Quorum', steps: [
        ['Write to 2 of 3', 'The write counts when two copies have it. W = 2.', 'writer>n1=v2 | writer>n2=v2', 'n1 ok v2; n2 ok v2; n3 - v1'],
        ['Read from 2 of 3', 'R = 2. Any two copies must include at least one that has the write.', 'n2>reader=v2 | ~n3>reader=v1', 'reader wait v2 and v1'],
        ['The newest version wins', 'R + W is more than N, so the groups always overlap.', '', 'reader ok saw v2'],
        ['Repair the old copy', 'The reader tells copy 3 what it missed.', 'reader>n3=v2', 'n3 ok v2'],
      ] },
      { name: 'Going back in time', steps: [
        ['Refresh once', 'Copy 1 is up to date.', 'reader>n1>reader=11 likes', 'n1 ok 11; n2 wait 10; n3 wait 10; reader ok saw 11'],
        ['Refresh again', 'Another copy answers and the number goes down.', '!reader>n3>reader=10 likes', 'reader bad 11, then 10?'],
        ['Monotonic reads', 'Keep one user on one copy. They may be behind, but they never go backwards.', 'reader>n1>reader=11 likes', 'reader ok saw 11'],
      ] },
    ],
  }),
  points: [
    ['Strong (linearizable)', 'Once a write is confirmed, everyone sees it. Costs waiting and fails during a split.'],
    ['Causal', 'You never see a reply before the message it answers.'],
    ['Read your writes', 'You always see your own changes, even if others see them later.'],
    ['Eventual', 'All copies agree some time after the writes stop. Fastest and most available.'],
  ],
  use: ['Strong for balances, seats, locks and unique names', 'Read your writes for profiles, settings and posts', 'Eventual for counters, feeds and search'],
  avoid: ['Asking for strong everywhere. Users pay for it in speed', 'Saying "eventual" without saying how many seconds you expect', 'Trusting clocks to decide who wrote last. Machine clocks disagree'],
  say: 'Seat bookings are strongly consistent, because they go through one leader. Your own profile edit is read-your-writes. Like counts are eventual, and I would expect them to catch up within a few seconds.',
  story: [
    ['📢', 'News in a village', 'You tell one person that the party moved to 8 pm. Slowly everybody hears it.'],
    ['🤷', 'For a while they disagree', 'Ask Ben and he says 7. Ask Asha and she says 8. By evening everyone says 8.'],
    ['🗳️', 'Ask more than one', 'If you ask three people and take the newest news, you are much more likely to get it right.'],
  ],
  link: 'Slowly hearing it is eventual consistency. Asking several and taking the newest is a quorum read.',
  why: 'With several copies of data, "what is the value?" has more than one possible answer for a short time. Making everybody always agree costs waiting time. So databases offer levels: from "always the newest" to "soon the newest". You pick the weakest level that still feels right to the user.',
  how: [
    ['Strong', 'After a write is confirmed, every read anywhere sees it. It needs agreement between copies, so it is slower.'],
    ['Eventual', 'If writes stop, all copies become equal after a while, often in much less than a second. Until then reads can be old.'],
    ['Promises for one person', 'Read your writes: you see your own changes. Monotonic reads: you never go back to an older state. These fix most things users notice.'],
    ['Causal', 'An answer never shows up before its question. Things that have nothing to do with each other may appear in any order.'],
    ['Quorum', 'With N copies, wait for W on a write and ask R on a read. If R + W is more than N, the two groups share at least one copy that has the newest value.'],
  ],
  example: ['Three copies, N = 3', ['W = 2, R = 2: 2 + 2 = 4, more than 3. Every read meets at least one new copy.', 'One machine may be down and both reads and writes still work.', 'W = 1, R = 1: very fast, but a read can hit an old copy.', 'W = 3, R = 1: fast reads, but one broken machine stops all writes.', 'W = 2 and R = 2 is the usual middle way.']],
  real: [
    ['Bank balance before a payment', 'Strong. The answer decides about money.'],
    ['Likes, views, feeds', 'Eventual is fine.'],
    ['Your own profile after an edit', 'Read your writes. Others may see it a second later.'],
  ],
  words: [
    ['Linearizable', 'The exact word for strong: it behaves like one single copy.'],
    ['Quorum', 'Enough copies to be sure, usually more than half.'],
    ['Last write wins', 'The change with the latest time stays, the other is dropped without a word.'],
  ],
  oops: [
    ['"Eventual means wrong"', 'It means late. Say how late and who would notice.'],
    ['"Everything must be strong"', 'Then every read waits for other machines. Use it where a wrong answer costs something.'],
  ],
  quiz: [
    ['N = 5. Which pair always meets the newest write?', ['W = 3, R = 3', 'W = 2, R = 2', 'W = 1, R = 4'], '3 + 3 = 6 is more than 5. The other sums are 4 and 5.'],
    ['You post a comment, reload, and it is gone. Then it is back. Which promise is broken?', ['Read your writes', 'Causal order', 'Atomicity'], 'You should always see your own change.'],
    ['What does last write wins risk?', ['A change is lost without anyone knowing', 'Reads become slow', 'Copies never agree'], 'Two people edit at once, and one edit simply disappears.'],
  ],
  remember: ['Strong is newest and slower, eventual is fast and a bit late.', 'R + W > N makes reads and writes overlap.', 'Users mostly care about seeing their own changes.'],
  questions: [
    ['Does R + W > N give strong consistency?', 'It makes reads overlap with finished writes, but failed writes, concurrent writes and loose quorums can still give odd results. For a real guarantee use a consensus system such as Raft.'],
    ['How do you settle two writes to the same key?', 'Last write wins is easy and loses data. Version vectors detect the clash so the app can merge. CRDTs are data types that merge by themselves.'],
    ['Why use W = 1?', 'For speed, when losing a few writes is fine, such as metrics.'],
  ],
  more: ['cap', 'replication', 'cqrs'],
});
