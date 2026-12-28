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
  questions: [
    ['Which one never shows old data?', 'Write-through comes closest, as long as every write goes through the cache. A script that writes straight to the database breaks it.'],
    ['How do you make write-back safer?', 'Keep the cache on more than one machine, save every second instead of every minute, or write the changes to a durable queue first.'],
  ],
  more: ['caching', 'cache-stampede', 'queues'],
});
