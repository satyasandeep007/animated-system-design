lesson({
  id: 'cache-writes', title: 'Cache write patterns', line: 'Write around, through, or back?',
  idea: 'Reading from a cache is easy. The design choice is what happens to it when data changes.',
  stage: sketch({
    label: 'Three ways to write when there is a cache',
    map: ['app cache db'],
    boxes: { app: 'service:App', cache: ['cache:Cache', 'Fast, but its memory is gone if it restarts.'], db: ['store:Database', 'Slow compared to memory, but it keeps data after a crash.'] },
    wires: 'app-cache cache-db',
    flows: [
      { name: 'Cache-aside', steps: [
        ['Write to the database', 'The app talks to the database directly. The cache is not in the way.', 'app>db=likes 11', 'db ok 11; cache wait 10, old'],
        ['Delete the cached copy', 'The next read will load the new value.', '!app>cache=delete', 'cache - empty'],
        ['Good default', 'Only data that people read ends up in the cache.', '', 'cache ok filled on read'],
      ] },
      { name: 'Write-through', steps: [
        ['Write to the cache', 'The app waits.', 'app>cache=likes 11', 'cache wait 11'],
        ['The cache writes to the database', 'Only when both have it does the app get its answer.', 'cache>db=likes 11', 'db ok 11; cache ok 11'],
        ['Then say done', 'Reads are always fresh. Every write pays for two trips.', 'cache>app=done', 'app ok a bit slower'],
      ] },
      { name: 'Write-back', steps: [
        ['Write to the cache and move on', 'The app gets its answer at once.', 'app>cache>app=likes 11', 'cache ok 11; db wait 10, old'],
        ['Many writes, one save', 'Fifty likes arrive. The cache keeps only the total.', 'app>cache=50 likes', 'cache ok 61'],
        ['Save later, in one go', 'One database write instead of fifty-one.', 'cache>db=likes 61', 'db ok 61'],
        ['The danger', 'If the cache dies before it saves, those writes are gone. Fine for likes, never for money.', '!app>cache=5 likes', 'cache down lost 5 likes'],
      ] },
    ],
  }),
  points: [
    ['Cache-aside', 'App writes the database and deletes the key. Simple, and the most common choice.'],
    ['Write-through', 'The write goes through the cache to the database before it is confirmed. Fresh reads, slower writes.'],
    ['Write-back', 'The cache confirms at once and saves later. Fastest writes, but a crash can lose them.'],
    ['Write-around', 'Write to the database and leave the cache alone until the key expires. Fine for data that is rarely read back soon.'],
  ],
  use: ['Cache-aside for most data', 'Write-through when a user reads their own change right away and a slower write is fine', 'Write-back for counters and metrics with very many small writes'],
  avoid: ['Write-back for orders, payments or anything you cannot lose', 'Write-through for data nobody reads. It fills memory with cold keys', 'Mixing patterns on the same key'],
  say: 'I use cache-aside by default. For like counts I use write-back, because thousands of small writes become one, and losing a few likes in a crash is acceptable. I would never do that for a balance.',
  story: [
    ['📒📚', 'Two books', 'You keep your address book at home and a copy in your bag. Then a friend moves.'],
    ['✍️✍️', 'Write in both now', 'Both are right at once, but you must walk home before you can go on.'],
    ['🎒', 'Only in the bag, home later', 'Very quick. But if you lose the bag on the way, the new address is gone.'],
    ['❌📒', 'Cross it out in the bag', 'Change the book at home, cross out the copy, and copy it again when you need it.'],
  ],
  link: 'Home is the database and the bag is the cache. Writing in both is write-through, bag first is write-back, and crossing out is cache-aside.',
  why: 'As soon as data lives in two places, a change has to reach both. The order you do it in decides three things: how fast a write is, how old a read may be, and what is lost in a crash. There is no order that wins all three, so you choose what matters for this data.',
  how: [
    ['Cache-aside: change the database, delete the copy', 'The most common way. The next reader misses once and fills the cache. Only data that someone really reads takes up memory.'],
    ['Write-through: change both before you answer', 'Reads right after a write are fast and new. Every write pays for two trips, and you may cache things nobody reads.'],
    ['Write-back: change the cache, save later', 'The answer is as fast as memory, and many changes to one key become one database write. A crash before saving loses them.'],
    ['Write-around: go past the cache', 'Write only to the database and let reads fill the cache. Good for data that is written a lot and rarely read, such as logs.'],
  ],
  example: ['Counting video views', ['A video gets 5,000 views a second.', 'Cache-aside or write-through: 5,000 database writes a second to one row. It will not keep up.', 'Write-back: add up in Redis and save the sum every 10 seconds.', 'That is 1 write instead of 50,000.', 'A crash loses at most 10 seconds of views, which is fine for views and never for money.']],
  real: [
    ['Shops and profiles', 'Cache-aside, because reading matters most.'],
    ['Views and likes', 'Write-back, because small losses do not hurt.'],
    ['Your laptop disk', 'It writes back. That is why you should not just pull the plug.'],
  ],
  words: [
    ['Write-through', 'Cache and database are both written before the answer.'],
    ['Write-back (write-behind)', 'The cache is written now, the database later.'],
    ['Dirty data', 'Data that is in the cache but not yet saved in the database.'],
  ],
  oops: [
    ['"I use write-back for payments because it is fast"', 'A crash loses money. Use it only for data you can afford to lose.'],
    ['Updating the cached value after each database write', 'Two writers can finish in a different order in cache and database. Deleting the key is safer.'],
  ],
  quiz: [
    ['Which way can lose data that the user was told is saved?', ['Write-back', 'Write-through', 'Cache-aside'], 'It answers before the database knows about it.'],
    ['Data is written every second and read once a month. What fits?', ['Write-around', 'Write-through', 'Write-back'], 'There is no point in filling the cache with things nobody reads.'],
    ['What is the price of write-through?', ['Every write is slower', 'Reads after a write are slow', 'Data is often lost'], 'It waits for the cache and the database.'],
  ],
  remember: ['Cache-aside is the normal choice.', 'Write-back is fastest and can lose data.', 'Ask: what happens if we crash right now?'],
  questions: [
    ['Which one never shows old data?', 'Write-through comes closest, as long as every write goes through the cache. A script that writes straight to the database breaks it.'],
    ['How do you make write-back safer?', 'Keep the cache on more than one machine, save every second instead of every minute, or write the changes to a durable queue first.'],
  ],
  more: ['caching', 'cache-stampede', 'queues'],
});
