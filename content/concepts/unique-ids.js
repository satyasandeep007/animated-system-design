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
  questions: [
    ['What if the clock jumps back?', 'Refuse to make ids until the clock passes the last time used, or keep using the last time. Going back could repeat an id.'],
    ['How does a server get its machine number?', 'Lease one from a coordination service such as etcd or ZooKeeper at start, or take it from the pod number.'],
    ['Are time-ordered ids strictly in order?', 'Only roughly, because clocks differ by a few milliseconds. For strict order in one chat, use a counter per chat.'],
  ],
  more: ['sharding', 'url-shortener', 'indexing'],
});
