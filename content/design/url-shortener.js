lesson({
  id: 'url-shortener', title: 'URL shortener', line: 'One link goes viral. Redirect a million clicks without the database',
  idea: 'Creating a link is rare and easy. Redirecting happens all the time and must be very fast.',
  problem: 'Short codes that never repeat',
  facts: [['100 to 1', 'redirects for each new link. An assumption that shapes the whole design'], ['7 letters', 'give 62^7, about 3.5 trillion codes'], ['Under 50 ms', 'is the goal for a redirect']],
  needs: [['Must have', 'Shorten', 'Give a long address and get a short one.'], ['Must have', 'Redirect', 'Open the short one and land on the long one.'], ['Nice to have', 'Own name', 'Choose the code yourself, if it is free.'], ['Nice to have', 'Expiry', 'A link can stop working after a date.'], ['Later', 'Statistics', 'Clicks per day, country and device.'], ['Not now', 'User pages', 'Teams, folders and billing.']],
  targets: [['Speed', 'p99 redirect under 50 ms', 'It is an extra stop before the page people want'], ['Availability', '99.99% for redirects', 'A dead shortener breaks links all over the web'], ['Correctness', 'A code never points to two addresses', 'Wrong once is a security problem'], ['Delay', 'Statistics within a minute', 'Nobody needs them sooner']],
  size: { users: 10, writes: 0.1, reads: 100, size: 500, unit: 'bytes', write: 'New links', read: 'Redirects', writeSays: 'One database can do this.', readSays: 'This is why the cache comes first.' },
  system: sketch({
    label: 'Architecture of a URL shortener. Press a box to read what it does.',
    map: ['. create db ids', 'user gateway cache .', '. redirect events stats'],
    tall: ['. user .', '. gateway .', 'create . redirect', 'ids db cache', 'stats . events'],
    boxes: {
      user: ['client:Browser', 'Sends a normal GET and follows the redirect.'], gateway: ['edge:Gateway', 'Rate limits creation. Redirects go straight through.'],
      create: ['service:Create', 'Checks the address, takes a code and saves both.'], redirect: ['service:Redirect', 'Finds the long address and answers 302. It does nothing else.'],
      ids: ['service:Code ranges', 'Hands out blocks of numbers, for example 1,000 at a time, so servers never clash.'], db: ['store:Links', 'Code to address. Always read by code, so a key-value store fits.'],
      cache: ['cache:Redis', 'Popular codes. Most clicks go to a small number of links.'], events: ['queue:Clicks', 'A click is written here and counted later.'], stats: ['store:Statistics', 'Totals per link and hour.'],
    },
    wires: 'user-gateway gateway-create gateway-redirect create-db create-ids redirect-cache redirect-db redirect-events events-stats',
    flows: [
      { name: 'Shorten', steps: [
        ['Send a long address', 'POST with the address and an optional own name.', 'user>gateway>create=long address', 'create wait checking'],
        ['Take a number', 'From the block in memory. A new block is only needed every 1,000 links.', 'create>ids>create=block', 'ids ok 1000 more'],
        ['Turn it into letters', 'The number is mixed up and written in base 62: aZ3k9Qp.', '', 'create ok aZ3k9Qp'],
        ['Save it', 'If the code already exists, the save fails and we take the next one.', 'create>db=save', 'db ok saved'],
        ['Done', 'Two network trips at most.', 'create>gateway>user=aZ3k9Qp', 'user ok has a link'],
      ] },
      { name: 'Redirect', steps: [
        ['Someone clicks', 'GET /aZ3k9Qp', 'user>gateway>redirect=aZ3k9Qp', 'redirect wait'],
        ['Look in the cache', 'For a popular link this is nearly always a hit.', 'redirect>cache>redirect=found', 'cache ok hit; db - resting'],
        ['Write down the click', 'Into a queue. The user does not wait for it.', 'redirect>events=click', 'events ok +1'],
        ['302, go there', 'The browser moves on by itself.', 'redirect>gateway>user=302', 'user ok on its way'],
        ['Count later', 'A worker adds clicks up in groups.', 'events>stats=+1,000', 'stats ok counted'],
      ] },
    ],
    faults: [
      { name: 'Redis is down', steps: [
        ['The cache does not answer', 'Give up after a few milliseconds.', '!user>gateway>redirect>cache=timeout', 'cache down'],
        ['Read the database', 'Each server also keeps the hottest links in its own memory for a few seconds.', 'redirect>db>redirect=slower', 'db wait busier; redirect ok still works'],
        ['Users see a small delay', 'Links do not change, so an old copy is still right.', 'redirect>gateway>user=302', 'user ok 20 ms slower'],
      ] },
      { name: 'Code ranges are down', steps: [
        ['No new blocks', 'Creation servers still have numbers in memory.', '!create>ids=no answer', 'ids down; create wait 600 left'],
        ['Creation goes on for a while', 'Redirects never needed this service at all.', 'user>gateway>create>db=save', 'db ok; create ok 599 left'],
      ] },
      { name: 'Statistics are slow', steps: [
        ['Clicks pile up in the queue', 'Nobody who clicks notices.', 'user>gateway>redirect>events=click', 'events wait growing; stats down'],
        ['They are counted later', 'The queue keeps them for days.', 'events>stats=catch up', 'stats ok; events ok empty'],
      ] },
    ],
  }),
  board: {
    load: 'About 35 new links and 3,500 redirects a second at the busiest time. Only 180 GB a year.',
    map: [
      'people cdn note1 expire abuse',
      'gate gate redir cache links',
      'app create ids . links',
      'note2 safe note3 replica links',
      'dash statapi stats count clicks',
    ],
    zones: { 'Finding': ['green', 'redir cache'], 'Making': ['blue', 'create ids'], 'Counting clicks': ['violet', 'statapi stats count clicks'] },
    boxes: {
      people: ['client:People', 'Browser or phone', 'Click on a short link, often from a message'], cdn: ['edge:CDN', 'Very popular links', 'Keeps a redirect for one minute'],
      gate: ['edge:API gateway', 'TLS, login for makers, limits', 'Redirects need no login. Making links is limited to 100 an hour for each account.'], app: ['client:Link maker', 'Website or API', 'Pastes a long address'],
      redir: ['service:Redirect', 'Many copies, no state', 'Finds the address and answers 302'], cache: ['cache:Hot links', 'Redis, 24 hours', 'About 1 in 5 links gets most of the clicks'],
      links: ['store:Links', 'DynamoDB or Cassandra', 'Split by code. One read by key finds the address, so it grows by adding machines. Three copies of each row. A row is about 500 bytes.'], create: ['service:Create', 'Number to 7 letters', 'Base 62 makes aZ3k9Qp out of a number'],
      ids: ['service:Code ranges', '1,000 numbers at a time', 'Two servers never get the same block'], safe: ['service:Address check', 'List of bad sites', 'Stops links to fraud before they are made'],
      replica: ['store:Other region', 'Copy, seconds behind', 'Readers far away are served nearby'], expire: ['service:Expiry', 'Built in, by date', 'Old rows vanish by themselves'], abuse: ['service:Reports', 'People and scanners', 'A bad link is switched off within a minute'],
      clicks: ['queue:Clicks', 'Kafka, by code', 'One small note for each click'], count: ['service:Counter', 'Adds up each minute', 'One write in place of thousands'], stats: ['store:Statistics', 'ClickHouse', 'Totals by link, hour and country'], statapi: ['service:Statistics API', 'Reads only totals', 'May be a minute behind'], dash: ['client:Dashboard', 'For link makers', 'Clicks over time, by country'],
    },
    notes: { note1: ['302, not 301', 'A browser remembers a 301 for good. Then we could not count or change it.'], note2: ['How many codes?', '62^7 is about 3.5 trillion. Enough for very many years.'], note3: ['Codes can be guessed', 'Numbers in a row are easy to try. Mix them before turning them into letters.'] },
    lines: ['~people>cdn=GET /aZ3k', '~cdn>gate=not known', '~gate>redir=code', '~redir>cache=first here', '~cache>links=if missing', 'app>gate=POST /links', 'gate>create=long address', 'create>ids=next block', 'create>safe=is it safe?', 'create>links=save, if new', '.links>replica=copy', '.redir>clicks=click', '.clicks>count=batches', '.count>stats=+4,812', '~statapi>stats=totals', '~dash>statapi=clicks', '.expire>links=delete old', '.abuse>links=switch off'],
    draw: [
      ['Making a link', 'I start with the rare path. A counter gives a number, and the number becomes seven letters. So there is no clash.', 'app gate create ids links note2 note3'],
      ['Following a link', 'This happens 100 times more often. One lookup by key, first in the cache, then a 302.', 'people cdn redir cache note1'],
      ['Counting clicks', 'The redirect never waits for statistics. It drops a note, and a counter adds them up.', 'clicks count stats statapi dash'],
      ['Safe and clean', 'I check addresses, switch off bad links quickly, let old ones expire and keep a copy in another region.', 'safe replica expire abuse'],
    ],
  },
  ideas: [['Reads first', 'A redirect touches the cache and maybe one key in the database. No joins and no counting.'], ['302 or 301', 'With 301 the browser remembers and you never see the next click. Use 302 if you want statistics or want to change the target.'], ['Codes from numbers', 'A number that never repeats gives a code that never repeats. No checking needed.'], ['Hide the order', 'Mix the number before you write it in base 62, or people can walk through all links one by one.']],
  hard: sketch({
    label: 'Two servers making short codes in three ways',
    map: ['s1 maker', 's2 db'],
    boxes: { s1: 'service:Server 1', s2: 'service:Server 2', maker: ['service:Code ranges', 'One row in a database: the next free block.'], db: ['cells:Saved codes =', 'The code column is unique.'] },
    wires: 's1-db s2-db s1-maker s2-maker',
    flows: [
      { name: 'Hash the address', steps: [
        ['Hash and cut to 7 letters', 'The full hash is long. We only keep the start.', 's1>db=aZ3k9Qp', 'db = *aZ3; s1 ok'],
        ['Another address, the same start', 'With hundreds of millions of links this happens.', '!s2>db=aZ3k9Qp', 'db = !aZ3; s2 bad taken'],
        ['Add something and try again', 'It works, but every save may need several tries, and more of them as you grow.', '~s2>db=try 2', 'db = aZ3 *Qw8; s2 wait 2 tries'],
      ] },
      { name: 'Random letters', steps: [
        ['Choose 7 letters by chance', 'Two servers need not talk to each other.', 's1>db=k2Xw7Lm | s2>db=Pq9sT4a', 'db = *k2X *Pq9; s1 ok; s2 ok'],
        ['Save only if it is new', 'The unique column protects you. A clash is rare while few of the 3.5 trillion are used.', '~s1>db=k2Xw7Lm?', 'db = !k2X Pq9; s1 wait try again'],
      ] },
      { name: 'Number ranges', steps: [
        ['Each server takes a block', 'Server 1 gets 1 to 1000, server 2 gets 1001 to 2000.', 's1>maker=block? | s2>maker=block?', 'maker ok next: 2001; s1 ok 1 to 1000; s2 ok 1001 to 2000'],
        ['Count from memory', 'No clash is possible, so one try is always enough.', 's1>db=1 | s2>db=1001', 'db = *1 *1001'],
        ['Server 1 crashes', 'The rest of its block is lost. With trillions of codes, nobody cares.', 's2>db=1002', 's1 down 998 lost; db = 1 1001 *1002'],
      ] },
    ],
  }),
  options: [['Number ranges', 'Never a clash, always one try', 'A small extra service, and you must hide the order', 'You create many links'], ['Random letters', 'Nothing to run, hard to guess', 'Now and then a second try', 'You want the simplest thing that works'], ['Hash the address', 'The same address gives the same code', 'More clashes as you grow', 'You must not store an address twice']],
  apis: [
    { verb: 'POST', path: '/v1/links', title: 'Create a short link', why: 'The only write that people wait for.', via: ['Gateway', 'Create', 'Links'], ask: `{
  "url": "https://example.com/a/very/long/page",
  "alias": "my-sale",        // optional
  "expires_at": "2027-03-01T00:00:00Z"
}`, get: `201 Created
{
  "code": "my-sale",
  "short_url": "https://sho.rt/my-sale"
}`, rules: ['Only http and https addresses. Block known bad sites.', 'A taken alias returns 409.', 'Rate limited per user, because spammers love shorteners.'] },
    { verb: 'GET', path: '/{code}', title: 'Redirect', why: 'Almost all traffic is this one call.', via: ['Gateway', 'Redirect', 'Redis'], ask: 'GET /my-sale', get: `302 Found
Location: https://example.com/a/very/long/page
Cache-Control: private, max-age=0`, rules: ['404 for an unknown code, 410 for one that has expired.', 'An unknown code is remembered for a short time too, so guessing does not reach the database.'] },
    { verb: 'GET', path: '/v1/links/{code}/stats', title: 'Read statistics', why: 'Reads ready-made totals, never single clicks.', via: ['Gateway', 'Statistics'], ask: 'GET /v1/links/my-sale/stats?by=day', get: `200 OK
{
  "total": 48211,
  "days": [{ "day": "2027-01-04", "clicks": 1290 }],
  "as_of": "2027-01-04T10:01:00Z"
}`, rules: ['Only for the owner of the link.', 'as_of shows how fresh the numbers are.'] },
  ],
  tables: [
    { name: 'links', cols: [['code', 'text', 'PK'], ['url', 'text'], ['owner_id', 'bigint', 'users'], ['created_at', 'timestamp'], ['expires_at', 'timestamp']], note: 'Key-value: every important read is by code.' },
    { name: 'users', cols: [['id', 'bigint', 'PK'], ['email', 'text']] },
    { name: 'code_ranges', cols: [['name', 'text', 'PK'], ['next_free', 'bigint']], note: 'One row. A server adds 1,000 to it and owns that block.' },
    { name: 'clicks_per_hour', cols: [['code', 'text', 'links'], ['hour', 'timestamp'], ['clicks', 'bigint']], note: 'Key is (code, hour). Made from the queue.' },
  ],
  stores: [['DynamoDB or Cassandra', 'Links', 'One read by key, and it grows by adding machines. Postgres is also fine up to a few billion rows with partitions'], ['Redis', 'Popular links', 'Most clicks hit few links'], ['Kafka', 'Clicks', 'Absorbs a viral moment'], ['ClickHouse', 'Totals', 'Good at adding up many rows']],
  pitch: 'Redirects are about a hundred times the creations, so I optimise the read. Each server takes a block of numbers, mixes them and writes them in base 62, so codes never clash. Links live in a key-value store with Redis in front. A redirect is one lookup and a 302, and the click goes to a queue, so statistics never slow anyone down.',
  tradeoffs: [['302', '301', 'More traffic for us, but we see each click and can change the target'], ['Number ranges', 'Hashing the address', 'The same address can have two codes'], ['Clicks through a queue', 'Counting at once', 'Totals are up to a minute late'], ['Key-value store', 'SQL', 'No free-form queries on links']],
  how: [
    ['Start with one server and one table', 'links(code, address). Create: insert a row. Redirect: find it by its code. This already works for thousands of users.'],
    ['Where do codes come from?', 'Take the number of the row and write it with 62 signs: 0 to 9, a to z, A to Z. 7 signs give 3.5 trillion codes.'],
    ['Clicks are 100 times more than new links', 'Put Redis in front. A few links get most of the clicks, so nearly all are answered from memory.'],
    ['Several servers create links', 'One counter for all would be a bottleneck. Give each server a block of 1,000 numbers that it can use up alone.'],
    ['People want statistics', 'Counting during the redirect would slow it down. Put each click in a queue and count later.'],
    ['The table grows', 'You only ever ask by code, so a key-value store that splits by key fits well.'],
  ],
  oops: [
    ['Taking the first 7 letters of a hash and hoping', 'Two addresses can get the same code. If you hash, you must check and try again.'],
    ['Using 301 and promising statistics', 'Browsers remember a 301 and do not come back. Use 302 if you want to count.'],
    ['Codes that simply count up', 'Anyone can walk through all links. Mix the number before you write it.'],
  ],
  words: [
    ['Base62', 'Writing a number with 62 signs: a to z, A to Z and 0 to 9. That makes the code short.'],
    ['Key generation service', 'The part that hands out codes nobody has used yet.'],
    ['301 and 302 redirect', 'Permanent and temporary. With 302 the browser asks us every time, so clicks can be counted.'],
    ['Read-heavy', 'Many more reads than writes. That is why a cache helps so much here.'],
  ],
  quiz: [
    ['How many codes do 7 signs out of 62 give?', ['About 3.5 trillion', 'About 434', 'About 62 million'], '62 x 62 x ... seven times.'],
    ['Why does the click go into a queue?', ['So the redirect does not wait for counting', 'So it is encrypted', 'Because Redis is full'], 'The person wants the page. The number can come a minute later.'],
    ['Redis is gone. What do people notice?', ['A slightly slower redirect', 'Broken links', 'Wrong pages'], 'The database still has every link.'],
  ],
  remember: ['Reads are 100 times the writes, so build for the redirect.', 'Codes from number blocks never clash.', 'Count clicks later.'],
  questions: [
    ['How long must a code be?', '6 letters in base 62 give 57 billion, 7 give 3.5 trillion. With one million new links a day, 7 letters last for thousands of years.'],
    ['How do you handle a link that suddenly gets a million clicks a minute?', 'Keep the hottest codes in the memory of each redirect server for a few seconds, so one Redis machine is not hit by all of them. A CDN can answer too, if exact statistics matter less.'],
    ['How do you stop abuse?', 'Rate limits, a check against lists of bad sites when a link is made and again later, and a warning page for reported links.'],
    ['How do you delete expired links?', 'Check the date on every read, and let the store remove old rows by itself with a time to live. Do not hand a code out again.'],
    ['How do you run in several regions?', 'Give each region its own number ranges and copy the links everywhere. A new link may take a second to work on the other side of the world.'],
  ],
  pushback: [
    ['Traffic is 10 times bigger. What breaks first?', 'Reads, not writes. At 100,000 redirects a second the database suffers first, so hot codes must come from the cache and from the memory of each redirect server. Writes are still small, so number ranges and one database for writes last a long time.'],
    ['Your whole cache cluster is lost. What happens?', 'Every redirect hits the database at once and it falls over. Let only one request per code through to the database, keep a small cache inside each server, and answer 503 for cold codes before you lose everything. Warm a new cache with the most clicked codes before you send traffic to it.'],
    ['Marketing wants click counts per link, live. How do you add that without slowing redirects?', 'Never write to a database on the redirect path. Put a click event on a log such as Kafka and answer at once. A stream job adds up counts per minute for reports. Counts may be seconds late, and after a crash a click may count twice, which is fine for a report.'],
    ['Which numbers do you promise and watch?', 'Redirect latency at p99 and errors, against a goal such as 99.95% under 50 ms. The cache hit rate, because a drop means the database is next. And how fast the number ranges are used, so they never run out by surprise.'],
  ],
  more: ['unique-ids', 'caching', 'bloom-filter', 'rate-limiting'],
});
