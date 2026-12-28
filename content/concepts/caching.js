lesson({
  id: 'caching', title: 'Caching', line: 'Keep the popular answers close',
  idea: 'A small number of things get most of the reads. Keep those in memory and the database can rest.',
  stage: sketch({
    label: 'An app reading through a cache in front of a database',
    map: ['user app cache', '. . db'],
    tall: ['user . .', 'app . cache', '. db .'],
    boxes: { user: 'client:User', app: ['service:App', 'Looks in the cache first. Only on a miss does it ask the database. This pattern is called cache-aside.'], cache: ['cache:Redis', 'Fast memory shared by all app servers. It can be emptied at any time and nothing is lost.'], db: ['store:Database', 'The truth. Every cached value can be rebuilt from here.'] },
    wires: 'user-app app-cache app-db',
    flows: [
      { name: 'Miss, then hit', steps: [
        ['Look in the cache first', 'The app asks for product 7. It is not there yet.', 'user>app>cache=product 7?', 'cache wait not found'],
        ['Ask the database', 'This is the slow trip, maybe 20 ms.', 'app>db>app=20 ms', 'db ok found'],
        ['Save a copy with an expiry', 'The copy will delete itself after 5 minutes.', 'app>cache=keep 5 min', 'cache ok product 7'],
        ['The next thousand readers', 'They get it in about 1 ms and the database hears nothing.', 'user>app>cache=1 ms', 'cache ok hit; db - resting'],
      ] },
      { name: 'The price changes', steps: [
        ['Write to the database first', 'The database is the truth, so it changes first.', 'user>app>db=price 90', 'db ok price 90; cache wait price 100'],
        ['Then delete the old copy', 'Delete it, do not update it. Two updates at the same time could leave the wrong one behind.', '!app>cache=delete', 'cache - empty'],
        ['The next reader refills it', 'A miss, one database read, and the new price is cached.', 'app>db>app>cache=price 90', 'cache ok price 90'],
        ['If the delete is lost', 'The old price stays until it expires. That is why every key has an expiry.', '', 'cache wait max 5 min old'],
      ] },
      { name: 'Memory is full', steps: [
        ['No room left', 'A cache is small on purpose. Something has to go.', 'app>cache=product 99', 'cache wait full'],
        ['Drop the least recently used', 'Whatever nobody has asked for in the longest time is removed. This is called LRU.', '', 'cache ok product 7 out'],
      ] },
    ],
  }),
  points: [
    ['Hit rate', 'The share of reads answered by the cache. Going from 90% to 95% halves the work left for the database.'],
    ['Expiry (TTL)', 'How old an answer may get. Pick it by asking what happens if a user sees this value late.'],
    ['Eviction', 'What to drop when memory is full. LRU drops the least recently used, LFU the least often used.'],
    ['Many layers', 'Browser, CDN, app memory, Redis, and the database itself. Each one saves a longer trip.'],
  ],
  use: ['The same data is read far more often than it changes', 'A slightly old answer is fine', 'The answer is slow to compute'],
  avoid: ['Money, stock or seat counts, where old data causes real harm', 'Keys with no expiry', 'Using a cache as the only copy of anything', 'Caching private data under a shared key'],
  say: 'Reads are about a hundred times the writes, so I use cache-aside with Redis. On a write I update the database and delete the key. Every key also has an expiry, so a missed delete heals itself. If Redis is down we read the database with a limit, so it is slower but still correct.',
  questions: [
    ['Why delete the key instead of updating it?', 'Two writers can update the cache in the opposite order from the database and leave an old value. A delete is safe in any order far more often, and the next read loads the truth.'],
    ['Can cache-aside still return old data?', 'Yes, for a short time. A reader can load the old row just before a write and save it just after the delete. The expiry limits how long that lasts.'],
    ['What if Redis dies?', 'All reads go to the database, which may not cope. Limit how many go through, serve old copies from app memory, and warm the cache as it returns.'],
    ['What do you put in the key?', 'Everything that changes the answer: the id, language, version, and the user id when the answer is private.'],
  ],
  more: ['cache-writes', 'cache-stampede', 'cdn', 'lru-cache'],
});
