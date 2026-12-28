lesson({
  id: 'cache-stampede', title: 'Cache stampede', line: 'One key expires and everyone runs to the database',
  idea: 'When a very popular key disappears, thousands of requests can miss at the same moment. Let one rebuild it while the rest wait.',
  stage: sketch({
    label: 'Three servers, a cache and a database when a popular key expires',
    map: ['s1 . .', 's2 cache db', 's3 . .'],
    boxes: { s1: 'service:Server 1', s2: 'service:Server 2', s3: 'service:Server 3', cache: ['cache:Redis', 'Holds the home page that everybody asks for.'], db: ['store:Database', 'Needs two seconds to build the home page.'] },
    wires: 's1-cache s2-cache s3-cache cache-db',
    flows: [
      { name: 'The stampede', steps: [
        ['All is well', 'The home page is cached. The database is asleep.', 's1>cache=home? | s2>cache=home? | s3>cache=home?', 'cache ok hit; db - resting'],
        ['The key expires', 'It lived for 5 minutes and is gone in one instant.', '', 'cache bad empty'],
        ['Everyone misses together', 'Every request that arrives in the next two seconds sees nothing.', '!s1>cache=miss | !s2>cache=miss | !s3>cache=miss', ''],
        ['They all rebuild the same page', 'Thousands of equal, slow queries. The database falls over, so the cache never fills.', '!s1>cache>db | !s2>cache>db | !s3>cache>db', 'db down overloaded'],
      ] },
      { name: 'One rebuilds', steps: [
        ['Server 1 takes a short lock', 'The first miss also sets a "rebuilding" key that lives a few seconds.', 's1>cache=lock', 'cache wait rebuilding; s1 ok my job'],
        ['The others wait or use the old copy', 'Serving a page that is a few seconds old is much better than an error.', '~s2>cache=old copy | ~s3>cache=old copy', 's2 wait old page; s3 wait old page'],
        ['One query', 'The database does the work once.', 's1>cache>db=1 query', 'db ok 1 query'],
        ['Everyone is fresh', 'The new page is saved and the lock goes away.', 'db>cache=new page', 'cache ok fresh; s2 ok; s3 ok'],
      ] },
      { name: 'Refresh early', steps: [
        ['Refresh before it expires', 'With a minute left, one random request rebuilds the page in the background.', 's2>cache>db=in advance', 'cache ok still served; db ok 1 query'],
        ['Nobody ever sees a miss', 'The old page is served until the new one is ready.', 'db>cache=new page', 'cache ok fresh'],
      ] },
    ],
  }),
  points: [
    ['Stampede', 'Many requests miss the same key and all do the same slow work.'],
    ['Avalanche', 'Many keys expire at the same time. Add a random extra minute to each expiry so they spread out.'],
    ['Penetration', 'Requests for things that do not exist always miss. Cache "not found" for a short time, or check a Bloom filter first.'],
    ['Hot key', 'One key gets more reads than one Redis machine can serve. Keep a one-second copy in each app server.'],
  ],
  use: ['Protect any key that is popular and slow to build', 'Add random time to every expiry. It costs nothing', 'Allow old copies while a new one is made'],
  avoid: ['A lock without an expiry. If its owner dies, nobody rebuilds', 'Warming nothing after a restart', 'Letting an empty cache send unlimited traffic to the database'],
  say: 'For hot keys I serve the old value while one request refreshes it, guarded by a short lock. I add random time to every expiry so keys do not die together, and I limit how many requests may reach the database when the cache is empty.',
  questions: [
    ['What is single flight?', 'Inside one server, equal requests share one running call. Ten waiting users cause one query. It is the cheapest first step and needs no shared lock.'],
    ['What if the server holding the lock dies?', 'The lock expires after a few seconds and the next request takes over. Readers still get the old copy meanwhile.'],
    ['How do you find hot keys?', 'Count requests per key on a sample in the app, or use the hot key report many caches have.'],
  ],
  more: ['caching', 'distributed-locks', 'bloom-filter'],
});
