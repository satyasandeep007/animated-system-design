lesson({
  id: 'sharding', title: 'Sharding', line: 'Split the data when one database is not enough',
  idea: 'Each machine holds a different part of the data. Everything depends on the key you split by.',
  stage: sketch({
    label: 'A router sending requests to three shards',
    map: ['. . s1', 'app router s2', '. . s3'],
    boxes: { app: 'service:App', router: ['edge:Shard router', 'Turns a key into a shard number. It can be a library, a proxy or the database itself.'], s1: ['store:Shard 1', 'A full database with its own replicas, holding a third of the users.'], s2: 'store:Shard 2', s3: 'store:Shard 3' },
    wires: 'app-router router-s1 router-s2 router-s3',
    flows: [
      { name: 'Split by user', steps: [
        ['Hash the user id', 'User 42 always gives the same number, so we always know where to look.', 'app>router=user 42', 'router ok shard 2'],
        ['Go to one shard', 'All data of user 42 is there. One machine does the work.', 'router>s2=orders of 42', 's2 ok user 42'],
        ['Other users go elsewhere', 'Three machines share the writes.', 'app>router>s1=user 7 | app>router>s3=user 12', 's1 ok user 7; s3 ok user 12'],
      ] },
      { name: 'The wrong question', steps: [
        ['"All orders of product 9"', 'The data is split by user, so any shard could have some.', 'app>router=product 9', 'router wait which one?'],
        ['Ask everyone', 'As slow as the slowest shard. This is fine sometimes and terrible on every request.', '~router>s1 | ~router>s2 | ~router>s3', 's1 wait; s2 wait; s3 bad slow today'],
        ['Better: a second copy', 'Keep a table split by product, or send it to a search index.', '', 'router ok copy by product'],
      ] },
      { name: 'A hot shard', steps: [
        ['One celebrity on shard 1', 'Millions want the same key.', '!app>router>s1=celebrity', 's1 bad 95% busy; s2 - 10% busy; s3 - 12% busy'],
        ['More shards do not help', 'One key is always on one shard.', '!app>router>s1=celebrity', 's1 bad 99% busy'],
        ['Split the key or cache it', 'Cache the reads. For writes, spread them over celebrity:0 to celebrity:9 and add them up.', 'app>router>s1=:0 | app>router>s2=:1 | app>router>s3=:2', 's1 ok; s2 ok; s3 ok'],
      ] },
    ],
  }),
  points: [
    ['By hash', 'Spreads evenly. Ranges, such as "all of June", touch every shard.'],
    ['By range', 'Ranges are easy. New data can all land on the last shard.'],
    ['By lookup table', 'A table says where each key lives. Flexible, but it must be fast and never lost.'],
    ['Pick the key well', 'It should appear in most queries, have many values, and spread the load. User id or tenant id is often right.'],
  ],
  use: ['Writes or data size are past what one strong machine can do', 'After caching, better queries, replicas and archiving old data', 'You can name a key that nearly every query includes'],
  avoid: ['Sharding early. It is hard to undo', 'Splitting by country or date without checking for hot spots', 'Transactions across shards. Keep things that change together on one shard'],
  say: 'I would shard by user id, because almost every query is for one user, so each request touches one shard. I would create many small logical shards from the start and move them between machines as we grow. Questions that cross users go to a search or analytics copy.',
  questions: [
    ['How do you add shards later?', 'Create, for example, 1,024 logical shards on a few machines at the start. Growing means moving whole logical shards, not every row.'],
    ['How do you move a shard with no downtime?', 'Copy it, stream the new changes until the copy has caught up, pause writes for a moment, switch the router, then delete the old one after a while.'],
    ['How do you make ids unique across shards?', 'Do not use one counter per table. Use time-ordered ids that include a machine number, or UUIDv7.'],
    ['Partitioning or sharding?', 'Partitioning splits a table, often within one machine. Sharding puts the parts on different machines.'],
  ],
  more: ['consistent-hashing', 'unique-ids', 'replication', 'saga'],
});
