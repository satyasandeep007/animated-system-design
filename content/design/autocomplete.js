lesson({
  id: 'autocomplete', title: 'Search suggestions', line: 'Type "ca" and see "cake recipes" before you blink',
  idea: 'Work out the best answers for every beginning in advance. Then a key press is only a lookup.',
  problem: 'An answer for every key press',
  facts: [['Under 100 ms', 'or people have already typed the next letter'], ['5 to 10', 'requests for each search, one for nearly every letter'], ['A day old', 'is fine for most suggestions, but not for breaking news']],
  needs: [['Must have', 'Suggest', 'The 10 best endings for what was typed.'], ['Must have', 'Rank', 'What many people search comes first.'], ['Must have', 'Learn', 'New searches appear by themselves.'], ['Must have', 'Block', 'Some words must never be suggested.'], ['Later', 'Personal', 'My own last searches first.'], ['Later', 'Typos', '"cofee" finds coffee.']],
  targets: [['Speed', 'p99 under 100 ms', 'Slower than typing is useless'], ['Availability', 'Search works without it', 'It is a help and not the search itself'], ['Fresh', 'Within a day, news within minutes', 'Two different needs, two ways'], ['Safety', 'A blocked word is gone within a minute', 'A bad suggestion ends up in the news']],
  size: { users: 100, writes: 5, reads: 40, size: 100, unit: 'bytes', write: 'Finished searches', read: 'Suggestion requests', writeSays: 'Only collected and counted later.', readSays: 'All of it from memory, and most from the browser and the CDN.' },
  system: sketch({
    label: 'Architecture of search suggestions. Press a box to read what it does.',
    map: ['user cdn suggest index', '. log hot build', '. files count block'],
    tall: ['user . cdn', 'log . suggest', 'files hot index', 'count build block'],
    boxes: {
      user: ['client:Browser', 'Waits 50 ms after each key, so fast typing sends less.'], cdn: ['edge:CDN', 'Short beginnings are the same for everyone. Keeps them for some minutes.'],
      suggest: ['service:Suggest', 'Looks up the beginning, mixes in what is hot now and removes blocked words.'], index: ['cache:Index', 'From each beginning to its 10 best answers. In memory, split and copied.'],
      log: ['queue:Searches', 'Every finished search, without a name.'], hot: ['cache:Hot now', 'What is searched much more than usual in the last minutes.'], files: ['store:Search logs', 'The searches of the last weeks.'],
      count: ['service:Counter', 'Adds up all searches every night.'], build: ['service:Builder', 'Makes a new index and switches over when it is ready.'], block: ['store:Block list', 'Words that must not be suggested. Kept by people.'],
    },
    wires: 'user-cdn cdn-suggest suggest-index user-log log-files log-hot suggest-hot files-count count-build build-index block-build ?block-suggest',
    flows: [
      { name: 'Type two letters', steps: [
        ['Press "c", then "a"', 'After a pause of 50 ms the browser asks for "ca".', 'user>cdn=ca', 'cdn wait seen before?'],
        ['Often it ends here', 'Thousands typed "ca" in the last minutes.', 'cdn>user=10 answers', 'cdn ok kept 5 min; user ok 15 ms'],
        ['A rare beginning', '"cake with r" is not in the CDN.', 'user>cdn>suggest=cake with r', 'suggest wait'],
        ['One lookup', 'No search and no sorting. The list is ready.', 'suggest>index>suggest=cake with r', 'index ok 10 ready'],
        ['Mix and clean', 'Add what is hot, remove what is blocked.', 'suggest>hot>suggest=anything hot? | block>suggest=list', 'suggest ok 10 left'],
        ['Show it', 'If an older answer comes after a newer one, the browser throws it away.', 'suggest>cdn>user=10 answers', 'user ok 60 ms'],
      ] },
      { name: 'Learn at night', steps: [
        ['All day: collect', 'Only searches that people really sent, not each letter.', 'user>log>files=cake recipes', 'files ok 500 million'],
        ['Count', 'Newer searches count more than old ones. Rare ones are dropped, also for privacy.', 'files>count=all', 'count ok 20 million left'],
        ['Build', 'For each beginning, the 10 best.', 'count>build=totals | block>build=not these', 'build wait 30 minutes'],
        ['Switch over', 'Load the new index next to the old one, then turn the pointer.', 'build>index=new version', 'index ok version 412'],
      ] },
      { name: 'Breaking news', steps: [
        ['Suddenly many search "storm"', '40 times more than on a normal day.', 'user>log>hot=storm', 'hot ok storm x40'],
        ['Mixed in within minutes', 'No need to wait for the night.', 'user>cdn>suggest>hot>suggest=st', 'suggest ok storm on top'],
        ['And gone again', 'When fewer people search for it, it sinks by itself.', '', 'hot - quiet; index ok unchanged'],
      ] },
    ],
    faults: [
      { name: 'Index server dies', steps: [
        ['One copy is gone', 'Each part of the index is on three machines.', '!suggest>index=no answer', 'index down 1 of 3'],
        ['Ask the next copy', 'After 20 ms, and nobody notices.', '~suggest>index>suggest=ca', 'index ok 2 of 3; suggest ok'],
      ] },
      { name: 'All of it is down', steps: [
        ['No suggestions', 'The browser waits at most 300 ms.', '!user>cdn>suggest=timeout', 'suggest down'],
        ['The search box still works', 'You type to the end and press Enter, as in 1999.', 'user>log=cake recipes', 'user ok can search'],
      ] },
      { name: 'A bad new index', steps: [
        ['The build has an error', 'It is only half as large as yesterday.', '!build>index=version 413', 'build bad too small'],
        ['It is not switched on', 'Checks run before: size, some known beginnings, blocked words.', '', 'index ok stays at 412'],
      ] },
    ],
  }),
  board: {
    load: 'About 700,000 requests a second at the busiest time. Most must end in the browser or at the CDN.',
    map: [
      'user cdn suggest index index',
      'note1 app suggest hot note2',
      'enter gate log stream block',
      'note3 files count build versions',
      'people clean totals test note4',
    ],
    zones: { 'Answer in 50 ms': ['blue', 'suggest index hot note2'], 'Learn at night': ['violet', 'files count build versions clean totals test note4'] },
    boxes: {
      user: ['client:Search box', 'Waits 50 ms after a key', 'Asks only when you stop for a moment'], app: ['client:Browser memory', 'Last 100 beginnings', 'Going back a letter asks nobody'], cdn: ['edge:CDN', '5 minutes', '"c" and "ca" are the same for all'],
      suggest: ['service:Suggest', 'Many copies, no state', 'Looks up the beginning, mixes in what is hot, removes blocked words. If anything is slow, it answers with what it has.'], index: ['cache:Index', 'In memory, split by first letters, 3 copies', 'Each beginning already has its 10 best answers. One key press is one lookup.'], hot: ['cache:Hot now', 'Redis, last 10 minutes', 'Searched far more than usual'],
      enter: ['client:Finished search', 'Enter or a click', 'Only these are counted'], gate: ['edge:Collector', 'Removes names', 'Fast, may lose a few'], log: ['queue:Searches', 'Kafka', 'No person, only words and place'], stream: ['service:Trend finder', 'Windows of a minute', 'Now against last week'], block: ['store:Block list', 'PostgreSQL', 'Works within a minute'],
      files: ['store:Search logs', 'Object storage', 'The last weeks'], count: ['service:Counter', 'Every night', 'New searches count more'], build: ['service:Builder', 'Top 10 for each start', 'Saves work for every key press'], versions: ['store:Index files', 'Version 41, 42, 43', 'Going back takes a minute'],
      clean: ['service:Filter', 'Rare and private', 'Drops what fewer than 50 people searched'], totals: ['store:Totals', 'Words and counts', 'Some hundred million rows'], test: ['service:Test', 'Before switching', '1,000 known beginnings must look right'], people: ['client:Editors', 'People', 'Block a word by hand'],
    },
    notes: { note1: ['100 ms', 'After that the next letter is typed. Every step has a budget.'], note2: ['Why not search?', 'Reading all words with "ca" and sorting them is slow. Do that once, at night.'], note3: ['Two speeds', 'The big list is a day old. Only news needs minutes.'], note4: ['A bad list?', 'Keep the old one next to it and switch back.'] },
    lines: ['~user>app=c, ca', '~user>cdn=GET ?q=ca', '~cdn>suggest=rare ones', '~suggest>index=one lookup', '~suggest>hot=hot?', 'enter>gate=search', '.gate>log=words', '.log>stream=read', '.stream>hot=storm', '.log>files=save', '.files>count=weeks', '.count>totals=save', '.totals>build', '.build>versions=new', '.versions>index=switch', '.files>clean=rare ones', '.clean>totals', '.build>test=try it', '~block>suggest=never these', 'people>block=add'],
    draw: [
      ['One key press', 'Most requests end in the browser or at the CDN. The rest is one lookup in memory.', 'user app cdn suggest index note1'],
      ['Collect', 'Only finished searches count. Names are removed before anything is saved.', 'enter gate log files'],
      ['Build at night', 'I count the last weeks, work out the top ten for every beginning, test the new list and switch over.', 'count clean totals build test versions note2 note4'],
      ['Breaking news', 'A small second path finds what suddenly grows and mixes it in within minutes.', 'stream hot note3'],
      ['What must not appear', 'A block list, kept by people, is checked last. It works within a minute.', 'block people'],
    ],
  },
  ideas: [['Do the work before the question', 'Sorting millions of texts takes too long for a key press. Reading a ready list takes a millisecond.'], ['Two speeds', 'The large index is built at night. A small list of hot things is updated every minute.'], ['Cache in the browser as well', 'Someone who types "ca", deletes and types "ca" again should not cause a second request.'], ['Never suggest what only few people searched', 'It could be a name or an address. A minimum number protects people.']],
  hard: sketch({
    label: 'Finding the best endings for "ca" in three ways',
    map: ['user find db', '. tree .', '. top .'],
    boxes: { user: 'client:Typed: ca', find: 'service:Suggest', db: ['store:All searches', '20 million texts with their numbers.'], tree: ['cells:Under "ca" =', 'The branch of the tree below c, a.'], top: ['cells:Best for "ca" =', 'What is shown.'] },
    wires: 'user-find find-db find-tree find-top',
    flows: [
      { name: 'Ask SQL', steps: [
        ['WHERE text LIKE "ca%"', 'With an index the rows are found.', 'user>find>db=ca%', 'db wait 400,000 rows'],
        ['Now sort by number', 'All 400,000, to take 10 of them.', '!db>find=sorting', 'db bad 800 ms; user wait typed on'],
        ['For each key press', 'And thousands of people type at the same time.', '', 'db bad overloaded'],
      ] },
      { name: 'A tree', steps: [
        ['Go down c, then a', 'Two steps, however many texts there are. This tree is called a trie.', 'user>find>tree=c, a', 'tree = cat cake car card ...'],
        ['Then collect all below', 'Still 400,000 endings to look at.', '!find>tree=walk all', 'tree = ~cat ~cake ~car ~card ...; find wait 200 ms'],
        ['Short beginnings are the worst', 'And they are the most common.', 'tree>find=10 best', 'top = cat cake car'],
      ] },
      { name: 'Ready lists', steps: [
        ['At night: save the 10 best', 'For each beginning, right where it is.', 'find>top=ca: 10 best', 'top = cat cake car'],
        ['A key press', 'One lookup, one answer.', 'user>find>top>find=ca', 'top = *cat *cake *car; find ok 1 ms'],
        ['The price is memory', 'Each text is found under several beginnings. But we only keep up to about 20 letters, and only ids.', '', 'find ok 1 ms; tree = '],
      ] },
    ],
  }),
  options: [['Ready lists', 'One lookup for each key', 'More memory, and built in advance', 'Many readers, answers that change slowly'], ['A tree without lists', 'Small, always up to date', 'Slow for short beginnings', 'Some thousand words, such as in an editor'], ['SQL with LIKE', 'Nothing to build', 'Far too slow with many texts', 'A small admin page']],
  pick: 0,
  apis: [
    { verb: 'GET', path: '/v1/suggest', title: 'Suggestions', why: 'Called for nearly every letter.', via: ['CDN', 'Suggest', 'Index'], ask: 'GET /v1/suggest?q=ca&lang=en&limit=10', get: `200 OK
Cache-Control: public, max-age=300

{ "q": "ca", "items": ["cat videos", "cake recipes"] }`, rules: ['The answer repeats q, so the browser can drop answers that are too late.', 'No user id in the address, or the CDN could not share it.'] },
    { verb: 'POST', path: '/v1/searches', title: 'Note a search', why: 'This is how it learns.', via: ['Searches'], ask: `{ "text": "cake recipes", "lang": "en" }`, get: '202 Accepted', rules: ['Sent when someone presses Enter or picks a suggestion.', 'Without a name, and kept for some weeks only.'] },
    { verb: 'PUT', path: '/v1/blocked/{text}', title: 'Block a text', why: 'For the safety team.', via: ['Gateway', 'Block list'], ask: 'PUT /v1/blocked/some%20bad%20text', get: '204 No Content', rules: ['Works within a minute, because Suggest checks the list on each answer.', 'The CDN copy of these beginnings is removed too.'] },
  ],
  tables: [
    { name: 'search_counts', cols: [['text', 'text', 'PK'], ['lang', 'text'], ['score', 'double'], ['last_seen', 'date']], note: 'score goes down a little every day, so old trends fade.' },
    { name: 'suggestions', cols: [['prefix', 'text', 'PK'], ['lang', 'text'], ['top', 'jsonb'], ['version', 'int']], note: 'The ready list. Lives in memory, with files as a backup.' },
    { name: 'blocked', cols: [['text', 'text', 'PK'], ['why', 'text'], ['by', 'bigint'], ['at', 'timestamptz']], note: 'Who blocked what, and why.' },
  ],
  stores: [['Memory, split by beginning', 'Index', 'One lookup in about a millisecond'], ['Object storage', 'Search logs and index files', 'Cheap, read at night in one go'], ['Redis', 'Hot now', 'Counters over the last minutes'], ['PostgreSQL', 'Block list', 'Small, changed by people, with history']],
  pitch: 'A key press must be a lookup and nothing more. Each night a job counts the searches of the last weeks and saves the ten best endings for each beginning. This index lives in memory, and the CDN keeps the common ones. A small stream job adds what is hot right now. Blocked words are removed at the last moment. If all of this is down, search itself still works.',
  tradeoffs: [['Lists built at night', 'Always live', 'New words come a day later, except hot ones'], ['Same for everyone', 'Personal lists', 'Less exact, but the CDN can help'], ['More memory', 'More work for each request', 'Memory is cheap, waiting is not'], ['A minimum count', 'Show everything', 'Rare searches are never suggested']],
  how: [
    ['Start with one table', 'text and count, and a query with LIKE "ca%" ORDER BY count LIMIT 10. With 10,000 texts it is fast enough.'],
    ['With 20 million it is too slow', 'Finding is not the problem, sorting is. So sort before anyone asks.'],
    ['Save the 10 best for each beginning', '"c", "ca", "cak", "cake". A key press is then one read from memory.'],
    ['It has to learn', 'Collect finished searches in a log, count them at night, build a new index and switch over.'],
    ['News cannot wait until tomorrow', 'A stream job counts the last minutes and compares them with a normal day. What sticks out is mixed in.'],
    ['Too many requests', 'Wait 50 ms before asking, keep answers in the browser, and let the CDN answer short beginnings.'],
  ],
  oops: [
    ['Updating the ready lists on every search', 'One search for "cake" would change c, ca, cak and cake each time. Collect and do it in one go.'],
    ['Only describing a trie', 'It is a good start, but the step that counts is saving the best answers at each beginning.'],
    ['Forgetting that answers can arrive out of order', 'The answer for "ca" may come after the one for "cak". The browser must check which one belongs to the present text.'],
  ],
  words: [
    ['Trie', 'A tree of letters. Each step down adds one letter to the word. Also called a prefix tree.'],
    ['Prefix', 'The letters typed so far.'],
    ['Top K', 'The few best answers, such as the ten most searched.'],
    ['Precomputing', 'Working out the answers before anybody asks.'],
    ['Debounce', 'Waiting for a short pause in typing before asking the server.'],
  ],
  quiz: [
    ['What makes a key press so fast?', ['The 10 best are already saved for each beginning', 'A very fast sort', 'A bigger database'], 'All the work was done at night.'],
    ['Why wait 50 ms before asking?', ['Fast typing then sends fewer requests', 'So the server can rest at night', 'To make it look nicer'], 'Nobody needs the answer for a letter that was typed on the way.'],
    ['Suggestions are down. What should happen to the search page?', ['It works without them', 'It shows an error', 'It waits for them'], 'They are a help and not the main thing.'],
  ],
  remember: ['Do the work before the question comes.', 'Slow index at night, small hot list by the minute.', 'It is only a help, so it must never block the search.'],
  questions: [
    ['How large is the index?', '20 million texts with about 15 beginnings each are 300 million entries, but most beginnings are shared. Say 100 million beginnings x 10 ids x 8 bytes = 8 GB plus the texts. It fits on one large machine, and we split it for speed and safety.'],
    ['How do you split it over machines?', 'By the first letters. But "s" is much more common than "x", so measure and make parts of equal load, not of equal size of the alphabet.'],
    ['How do you handle typos?', 'When there are few results, look for texts that differ in one or two letters. Or learn from people: those who typed "cofee" often searched "coffee" right after.'],
    ['How do you make it personal?', 'Keep the last searches of a person on the phone or in a small store, and mix them in front in the browser. The shared part still comes from the CDN.'],
    ['How do you know it is any good?', 'Measure how often a suggestion is picked, at which place, and how many letters it saved. Try changes on a small group first.'],
  ],
  more: ['search-index', 'caching', 'stream-processing', 'cdn'],
});
