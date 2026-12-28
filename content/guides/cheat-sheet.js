lesson({
  id: 'cheat-sheet', title: 'Cheat sheet', line: 'One page to read the evening before',
  idea: 'Problem on the left, first idea in the middle, the thing to watch out for on the right.',
  blocks: [
    { type: 'table', title: 'If you hear this, think of that', head: ['Problem', 'First idea', 'Watch out for'], rows: [
      ['Reads are slow', 'Index, then cache, then read copies', 'Old answers'], ['Writes are too many', 'Queue, groups, then sharding', 'Hot keys'], ['Users are far away', 'CDN, then a region nearby', 'Copies that disagree'],
      ['Two people want one thing', 'Row lock or conditional update', 'Deadlocks, holds that never end'], ['A request may come twice', 'Idempotency key with a unique column', 'Checking and saving in two steps'], ['Save data and send an event', 'Outbox', 'Events that come twice'],
      ['A job crosses services', 'Saga with undo steps', 'An undo that fails'], ['Another service is slow', 'Timeout, circuit breaker, plan B', 'Retries on every level'], ['One caller takes everything', 'Rate limit per caller', 'Limits only by IP'],
      ['Work takes minutes', 'Queue and workers, answer 202', 'Jobs that always fail'], ['The server must speak first', 'WebSocket or SSE', 'Missed messages after a break'], ['Find what is near', 'Geohash, H3 or PostGIS', 'Neighbour squares'],
      ['Search in text', 'Inverted index', 'The index is a copy and runs behind'], ['Large files', 'Object storage and signed links', 'Files that never finish'], ['Only one may be in charge', 'Lease in etcd, with a fencing number', 'A frozen leader that wakes up'], ['Long lists', 'Cursor, not page number', 'Two items with the same time']] },
    { type: 'table', title: 'Pairs you must be able to compare', head: ['A or B', 'Take A when', 'Take B when'], rows: [
      ['SQL or NoSQL', 'Rules, relations, new questions', 'A huge load with known queries'], ['Queue or log', 'Each job is done once and gone', 'Many readers, replay'], ['Fan-out on write or read', 'Few followers', 'Very many followers'], ['Strong or eventual', 'Money, seats, unique names', 'Likes, feeds, search'],
      ['Sync or async copy', 'Nothing may be lost', 'Speed matters more'], ['REST or gRPC', 'Public, simple, cached', 'Inside, many calls'], ['WebSocket or SSE', 'Both sides talk', 'Only the server talks'], ['Lock or version check', 'Clashes are common', 'Clashes are rare'],
      ['Monolith or services', 'One team, new product', 'Teams block each other'], ['Strategy or state', 'The caller chooses', 'It changes by itself'], ['Composition or inheritance', 'Nearly always', 'A true and stable "is a"']] },
    { type: 'cards', title: 'Numbers to remember', items: [['1 million a day', 'is about 12 a second.'], ['99.9%', 'is about 43 minutes down in 30 days. 99.99% is about 4.'], ['62^7', 'is 3.5 trillion short codes.'], ['1 ms, 150 ms', 'Redis in the same place, and a trip between continents.'], ['3 copies, 2 votes', 'survive the loss of one machine.'], ['10 bits', 'per item give a Bloom filter with 1% false yes.']] },
    { type: 'table', title: 'SOLID in one line each', head: ['Letter', 'Rule', 'Warning sign'], rows: [['S', 'One reason to change', 'The word "and" in its description'], ['O', 'Add code, do not edit old code', 'The same switch in many places'], ['L', 'A child keeps the promises of its parent', '"Not supported" errors'], ['I', 'Small interfaces', 'Empty methods'], ['D', 'Depend on a promise, get the real thing from outside', 'new Database() inside a rule']] },
  ],
  questions: [
    ['What five things should every design answer mention?', 'What must never go wrong, where the data lives and why, what happens on a retry, what breaks and what people notice, and what you would watch.'],
    ['What is the best last sentence?', 'Name the hard part, your choice, what it costs, and what you would do next.'],
  ],
  more: ['hld-interview', 'lld-interview', 'estimation'],
});
