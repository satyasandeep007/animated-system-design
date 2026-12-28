lesson({
  id: 'leader-election', title: 'Leader election and Raft', line: 'Agree on who is in charge, even when machines die',
  idea: 'A leader needs votes from more than half. Two halves of a broken network cannot both have a majority, so there is never a second leader with power.',
  stage: sketch({
    label: 'Three servers choosing a leader and copying a log',
    map: ['. a .', 'client . .', 'b . c'],
    tall: ['client . .', '. a .', 'b . c'],
    boxes: { client: 'client:Client', a: ['service:Server A', 'Every server is a leader, a follower or a candidate.'], b: 'service:Server B', c: 'service:Server C' },
    wires: 'client-a a-b a-c b-c ?client-b',
    flows: [
      { name: 'An election', steps: [
        ['A is the leader', 'It sends a small heartbeat to the others all the time.', 'a>b=alive | a>c=alive', 'a ok leader, term 1; b - follower; c - follower'],
        ['A dies', 'The heartbeats stop.', '', 'a down'],
        ['B notices first', 'Each server waits a random time. The timer of B ran out first, so it starts term 2.', '~b>c=vote for me?', 'b wait candidate, 2'],
        ['C votes yes', 'B now has 2 of 3 votes, counting its own. That is a majority.', 'c>b=yes', 'b ok leader, term 2; c - follower'],
        ['A comes back', 'It sees term 2, which is newer than its own, and becomes a follower.', 'b>a=alive, term 2', 'a wait follower'],
      ] },
      { name: 'Copy the log', steps: [
        ['A write goes to the leader', 'It is added to the log, but not confirmed yet.', 'client>a=x = 5', 'a wait x saved'],
        ['Send it to the followers', 'Both save it.', 'a>b=x = 5 | a>c=x = 5', 'b wait x saved; c wait x saved'],
        ['A majority has it', 'Two of three is enough, so one slow server does not hold things up.', 'b>a=saved', 'a ok x confirmed'],
        ['Answer the client', 'Any future leader must have this entry, because it needs votes from a majority that includes someone who has it.', 'a>client=done', 'client ok; b ok; c ok'],
      ] },
      { name: 'A split network', steps: [
        ['A is cut off', 'It still believes it is the leader.', '!a>b=lost | !a>c=lost', 'a wait leader, term 1'],
        ['B and C choose B', 'They are a majority.', 'c>b=yes', 'b ok leader, term 2; c - follower'],
        ['Writes to A cannot finish', 'It has 1 of 3, so it never confirms anything. That is what keeps the data safe.', '!client>a=x = 9', 'a bad no majority'],
        ['Writes to B work', 'When the network heals, A drops its unfinished entry and copies from B.', 'client>b=x = 7', 'b ok x confirmed'],
      ] },
    ],
  }),
  points: [
    ['Majority', 'More than half. 3 servers survive 1 failure, 5 survive 2. An even number adds cost but no safety.'],
    ['Term', 'A number that goes up with every election. Older terms are ignored.'],
    ['Log', 'All servers apply the same entries in the same order, so they end up equal.'],
    ['Lease', 'The leader holds the job for a few seconds and must renew it. If it cannot, it must stop.'],
  ],
  use: ['Choosing one main database', 'Making sure one scheduler runs a job', 'Small, critical data: settings, locks, who owns which shard'],
  avoid: ['Writing your own Raft. Use etcd, ZooKeeper or Consul', 'Putting large data through it. Every write waits for a majority', 'Placing all members in one building'],
  say: 'I would not build consensus myself. The schedulers compete for a lease in etcd. The winner renews it every few seconds, and each action carries the lease number, so a leader that was frozen and wakes up late is refused.',
  questions: [
    ['Why random timers?', 'So two servers rarely ask for votes at the same time. If the vote is split, they wait another random time and try again.'],
    ['Raft or Paxos?', 'They give the same guarantee. Raft was designed to be easier to understand, so new systems often use it.'],
    ['Can followers answer reads?', 'They may be behind. For a fresh answer, ask the leader, which first confirms that it still is the leader.'],
  ],
  more: ['replication', 'distributed-locks', 'cap'],
});
