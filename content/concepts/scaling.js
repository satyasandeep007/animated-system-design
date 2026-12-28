lesson({
  id: 'scaling', title: 'Scaling', line: 'A bigger machine, or more machines?',
  idea: 'Scale up until it gets expensive or risky. Then scale out, which only works if any server can handle any request.',
  stage: sketch({
    label: 'One server compared with several servers behind a load balancer',
    map: ['. . s1 .', 'users lb s2 state', '. . s3 .'],
    boxes: { users: ['client:Users', 'Everyone sending requests.'], lb: ['edge:Load balancer', 'Gives each request to a server that is free and healthy.'], s1: 'service:Server 1', s2: ['service:Server 2', 'Keeps nothing in memory that only it knows. That is what makes it easy to add or replace.'], s3: 'service:Server 3', state: ['store:Shared state', 'Sessions, carts and files live here, so every server can reach them.'] },
    wires: 'users-lb lb-s1 lb-s2 lb-s3 s1-state s2-state s3-state',
    flows: [
      { name: 'One server', steps: [
        ['One server does everything', 'This is a good start. It is cheap and simple.', 'users>lb>s2=100 / s', 's1 down not added; s3 down not added; s2 ok 20% busy'],
        ['Traffic grows, buy a bigger one', 'Scaling up needs no code change. More processors and memory, same program.', 'users>lb>s2=800 / s', 's2 wait 90% busy'],
        ['Then it stops', 'There is a largest machine you can buy, and when this one dies everything is gone.', '!users>lb>s2=2,000 / s', 's2 down no spare'],
      ] },
      { name: 'Many servers', steps: [
        ['Share the work', 'Three normal servers take a third each. Need more? Add another.', 'users>lb>s1=700 / s | users>lb>s2=700 / s | users>lb>s3=700 / s', 's1 ok 35% busy; s2 ok 35% busy; s3 ok 35% busy'],
        ['Asha logs in on server 1', 'The session is saved in shared storage, not inside server 1.', 'users>lb>s1>state=login', 'state ok session saved'],
        ['Her next click lands on server 3', 'It reads the same session. She never notices the change.', 'users>lb>s3>state=who is this?', 's3 ok knows Asha'],
        ['Server 1 dies', 'The load balancer stops using it. The other two take over and nobody is logged out.', 'users>lb>s2 | users>lb>s3', 's1 down gone; s2 wait 52% busy; s3 wait 52% busy'],
      ] },
    ],
  }),
  points: [
    ['Scale up', 'Give one machine more power. No code changes, but it has a ceiling and one failure stops everything.'],
    ['Scale out', 'Add more machines. Almost no ceiling and it survives failures, but state must move out of the server.'],
    ['Stateless servers', 'A server that keeps no user data in memory can be added, removed or replaced at any time.'],
    ['The database is next', 'App servers are easy to copy. The shared database then becomes the slow part, which leads to caching, replicas and sharding.'],
  ],
  use: ['Scale up first when traffic is small and the team is small', 'Scale up a SQL database for as long as you comfortably can', 'Scale out app servers early, because it also protects you from failures'],
  avoid: ['Keeping sessions or uploaded files on one server', 'Splitting the data before you need to', 'Running with no spare room. If one of three dies, the other two need space for its work'],
  say: 'I start with a few stateless servers behind a load balancer, so I can add more and lose one safely. State goes to a shared database or cache. The database is what I expect to outgrow first, so I plan caching and read replicas before sharding.',
  questions: [
    ['What makes a server stateless?', 'Any request can go to any server and get the right answer, because nothing it needs is stored only in that server.'],
    ['Why not always scale out?', 'More machines mean network calls, partial failures and harder debugging. One strong machine is simpler and often enough.'],
    ['How do you know when to add a server?', 'Watch processor use, memory and response time at the busiest hour. Add when losing one server would push the others past a safe level.'],
  ],
  more: ['load-balancing', 'caching', 'replication', 'sharding'],
});
