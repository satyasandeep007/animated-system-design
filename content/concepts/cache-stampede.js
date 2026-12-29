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
  story: [
    ['🥐', 'One tray of croissants', 'A bakery always has a tray ready. Everyone is served in seconds.'],
    ['😱👥👥', 'The tray is empty', 'At 8:00 the tray runs out, and 200 people all shout "bake one for me!" at the same moment.'],
    ['👨‍🍳✋', 'One baker bakes', 'Better: one person bakes a new tray and the others wait two minutes. Or bake before the tray is empty.'],
  ],
  link: 'The tray is a popular cache key and running out is its expiry. Everyone baking is a stampede on the database. One baker is a lock, also called single flight.',
  why: 'A cache hides how much traffic there is. If a key with 10,000 readers a second disappears, all of them miss together and send the same slow query. The database falls over, so nobody can fill the cache again, and the whole site stays down.',
  how: [
    ['Let one do the work', 'On a miss, try to set a small lock key in Redis that ends after some seconds. Whoever gets it asks the database. The others wait a little and look in the cache again.'],
    ['Refresh before the end', 'While the value is still good but nearly old, let one request renew it in the background. Readers never see a miss.'],
    ['Serve the old value meanwhile', 'Keep the old copy a bit longer. An answer that is one minute old is better than none.'],
    ['Spread the end times', 'If a thousand keys are saved together with 300 seconds, they also end together. Use 300 plus a random 0 to 60.'],
    ['Remember "does not exist"', 'If someone keeps asking for an id that is not there, every request goes to the database. Save the empty answer for a short time too.'],
  ],
  example: ['The home page at expiry', ['The home page query takes 500 ms and gets 4,000 readers a second.', 'It expires. For half a second everybody misses: 4,000 x 0.5 = 2,000 equal queries.', 'The database can run about 200 at once, so it stops responding.', 'With a lock, exactly 1 query runs and the rest wait half a second.', 'With an early refresh, nobody waits at all.']],
  real: [
    ['News and home pages', 'One key that everybody reads.'],
    ['After a restart', 'An empty cache makes every key a miss. Fill the important keys before you send traffic.'],
    ['CDNs', 'They join equal requests too, often under the name request collapsing.'],
  ],
  words: [
    ['Single flight', 'Many equal requests share one trip to the database.'],
    ['Jitter', 'A small random extra time, so things do not all happen together.'],
    ['Cache avalanche', 'Many keys end at once, or the cache itself goes down.'],
    ['Cache penetration', 'Requests for things that do not exist pass through the cache every time.'],
  ],
  oops: [
    ['A lock without an end time', 'If the holder crashes, nobody can fill the key again. Give the lock an expiry.'],
    ['The same expiry for all keys', 'Add a random part, or you build the avalanche yourself.'],
  ],
  quiz: [
    ['Why add a random number to the expiry?', ['So keys saved together do not end together', 'To make keys harder to guess', 'To save memory'], 'Otherwise a big import creates thousands of misses in the same second.'],
    ['A robot asks for random product ids that do not exist. What helps?', ['Cache the empty answer for a short time', 'Give real products a longer expiry', 'Add more app servers'], 'This is penetration. A Bloom filter in front helps as well.'],
    ['What do the others do while one request rebuilds the key?', ['Wait briefly, or take the old value', 'Ask the database as well', 'Delete the key'], 'The whole point is that only one asks the database.'],
  ],
  remember: ['One popular key ending can take down a database.', 'Let one rebuild, or refresh before the end.', 'Add random time to every expiry.'],
  questions: [
    ['What is single flight?', 'Inside one server, equal requests share one running call. Ten waiting users cause one query. It is the cheapest first step and needs no shared lock.'],
    ['What if the server holding the lock dies?', 'The lock expires after a few seconds and the next request takes over. Readers still get the old copy meanwhile.'],
    ['How do you find hot keys?', 'Count requests per key on a sample in the app, or use the hot key report many caches have.'],
  ],
  more: ['caching', 'distributed-locks', 'bloom-filter'],
});
