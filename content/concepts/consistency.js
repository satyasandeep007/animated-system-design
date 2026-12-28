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
  questions: [
    ['Does R + W > N give strong consistency?', 'It makes reads overlap with finished writes, but failed writes, concurrent writes and loose quorums can still give odd results. For a real guarantee use a consensus system such as Raft.'],
    ['How do you settle two writes to the same key?', 'Last write wins is easy and loses data. Version vectors detect the clash so the app can merge. CRDTs are data types that merge by themselves.'],
    ['Why use W = 1?', 'For speed, when losing a few writes is fine, such as metrics.'],
  ],
  more: ['cap', 'replication', 'cqrs'],
});
