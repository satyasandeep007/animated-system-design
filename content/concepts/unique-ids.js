lesson({
  id: 'unique-ids', title: 'Unique ids', line: 'Many machines, no shared counter, no repeats',
  idea: 'Put the time first and the machine number after it. Every machine can make ids alone, and they still sort by time.',
  stage: sketch({
    label: 'Two servers creating ids in different ways',
    map: ['s1 counter', 's2 id'],
    boxes: { s1: 'service:Server 1', s2: 'service:Server 2', counter: ['store:Counter in SQL', 'One row that goes up by one.'], id: ['cells:The id =', 'What the server hands out.'] },
    wires: 's1-counter s2-counter ?s1-id ?s2-id',
    flows: [
      { name: 'One counter', steps: [
        ['Ask the database', 'It gives 101, then 102. Short and in order.', 's1>counter=next? | s2>counter=next?', 'counter ok 102; s1 ok 101; s2 ok 102'],
        ['Everyone waits for one row', 'Every new record needs this trip, and if it dies nobody can create anything.', '!s1>counter | !s2>counter', 'counter down; s1 bad stuck; s2 bad stuck'],
        ['Take them in blocks', 'Server 1 takes 1,000 numbers at once and hands them out from memory. This is often good enough.', 's1>counter=1000 please', 'counter ok 1102; s1 ok 103 to 1102'],
      ] },
      { name: 'Random UUID', steps: [
        ['Roll 122 random bits', 'No one to ask. A repeat is so unlikely that you can ignore it.', 's1>id=f3a9...', 'id = f3a9 1c.. 77..; s1 ok; s2 ok'],
        ['But the order is random', 'New rows land all over the index, so the database keeps loading different pages.', '!s1>id=02bd...', 'id = !02bd !e1.. !9f..; s1 wait slow inserts'],
      ] },
      { name: 'Time first', steps: [
        ['Start with the time', 'Milliseconds since a fixed day: 41 bits, enough for about 69 years.', 's1>id=time', 'id = *time _ _'],
        ['Add the machine number', '10 bits: up to 1,024 machines, so two servers never clash.', 's1>id=machine 1', 'id = time *m1 _'],
        ['Add a small counter', '12 bits: 4,096 ids in the same millisecond on one machine.', 's1>id=0, 1, 2...', 'id = time m1 *0'],
        ['Server 2 does the same alone', 'No waiting, no clash, and newer ids are larger. This layout is called Snowflake.', 's2>id=its own', 'id = time *m2 0; s1 ok; s2 ok'],
      ] },
    ],
  }),
  points: [
    ['Snowflake', '64 bits: time, machine, counter. Fits a normal number column and sorts by time.'],
    ['UUIDv7', '128 bits, time first and random after. No machine numbers to manage. A good modern default.'],
    ['UUIDv4', 'Fully random. Safe to make anywhere, but hard on database indexes.'],
    ['Public ids', 'Counting ids tell others how many orders you have and are easy to guess. Always check permission too.'],
  ],
  use: ['UUIDv7 when you want no coordination', 'Snowflake when you want 64-bit numbers at a high rate', 'A database counter when there is one database. Simple wins'],
  avoid: ['A plain timestamp as an id. Two records can share a millisecond', 'Sending 64-bit ids to JavaScript as numbers. Send them as text', 'Trusting an id to be secret'],
  say: 'I use 64-bit time-ordered ids with a machine number. Each server makes them in memory, so there is nothing to wait for, and new rows go to the end of the index. In the API they are strings.',
  story: [
    ['🎟️', 'One ticket machine', 'Everyone takes a number from one machine. The numbers are in order, but the queue in front of it gets long.'],
    ['🎲', 'Everyone rolls dice', 'With enough dice nobody ever gets the same number. No queue, but the numbers have no order.'],
    ['🕐🔢', 'Time, desk and count', 'Each desk writes "10:42, desk 5, number 3". Unique without asking anyone, and it sorts by time.'],
  ],
  link: 'The machine is a database counter, the dice are UUIDv4, and time plus desk plus count is a Snowflake id.',
  why: 'With one database, a counter gives 1, 2, 3. With many servers or shards, a shared counter becomes the slowest part and a single point of failure. You need ids that every machine can make alone, that never clash, and that ideally sort by time so the database stays fast.',
  how: [
    ['One counter', 'Simple and short. All writes wait for it, and anyone can guess how many orders you have.'],
    ['UUIDv4', '122 random bits. Two equal ones are so unlikely that you can ignore it. But new rows land anywhere in the index, which makes large tables slower.'],
    ['Snowflake', '64 bits: 41 for milliseconds since a start date, 10 for the machine, 12 for a count inside the millisecond.'],
    ['UUIDv7', 'A UUID that starts with the time. Sorts well, needs no machine number, takes 128 bits.'],
    ['Give out blocks', 'Or a server takes 1,000 numbers at once from the counter and hands them out from memory.'],
  ],
  example: ['How far does Snowflake go?', ['12 bits of count: 4,096 ids in one millisecond on one machine.', 'That is about 4 million a second for each machine.', '10 bits of machine: 1,024 machines.', '41 bits of time: 2 trillion milliseconds, about 69 years.', 'More than enough, in a number that fits a BIGINT column.']],
  real: [
    ['X (Twitter) and Discord', 'Use Snowflake ids. You can read the time out of them.'],
    ['Stripe', 'Adds a short word in front, such as pay_ or cus_, so people see what an id belongs to.'],
    ['PostgreSQL 18', 'Has uuidv7() built in.'],
  ],
  words: [
    ['Collision', 'Two things get the same id.'],
    ['Time-ordered', 'Newer ids are larger, so sorting by id sorts by time.'],
    ['Clock drift', 'Clocks on different machines slowly move apart.'],
  ],
  oops: [
    ['Showing 1, 2, 3 in public links', 'Rivals count your orders and people try the next number. Use random public ids, and still check who may see what.'],
    ['Sending 64-bit ids as numbers to a browser', 'JavaScript is exact only up to 2^53. Send them as text.'],
  ],
  quiz: [
    ['Why are random ids slow in a very large table?', ['New rows land all over the index', 'They are too long to print', 'They clash often'], 'Time-ordered ids are added at the end, so the busy part stays in memory.'],
    ['How can two Snowflake machines avoid equal ids?', ['Each has its own machine number', 'They ask each other every time', 'They use different start dates'], 'Even in the same millisecond with the same count, the machine part differs.'],
    ['The clock of a machine jumps back by 5 ms. What should it do?', ['Wait until the time has passed', 'Go on as normal', 'Use random numbers'], 'Otherwise it could make ids it has already given out.'],
  ],
  remember: ['Time first, then machine, then count.', 'Time-ordered ids keep the index fast.', 'Public ids should not be easy to guess.'],
  questions: [
    ['What if the clock jumps back?', 'Refuse to make ids until the clock passes the last time used, or keep using the last time. Going back could repeat an id.'],
    ['How does a server get its machine number?', 'Lease one from a coordination service such as etcd or ZooKeeper at start, or take it from the pod number.'],
    ['Are time-ordered ids strictly in order?', 'Only roughly, because clocks differ by a few milliseconds. For strict order in one chat, use a counter per chat.'],
  ],
  more: ['sharding', 'url-shortener', 'indexing'],
});
