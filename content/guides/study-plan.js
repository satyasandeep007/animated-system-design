lesson({
  id: 'study-plan', title: 'Two week study plan', line: 'What to learn on which day, and how to make it stick',
  idea: 'About 90 minutes a day. Read a little, watch the animation, close the page and explain it aloud.',
  blocks: [
    { type: 'how', title: 'How to study one lesson', items: [
      ['Read the story', 'It takes a minute. If you can tell the story again, you already have the main idea.'],
      ['Play the animation twice', 'First just watch. The second time stop before each step and guess what comes next.'],
      ['Close the page and explain it', 'Aloud, in your own words, for one minute. Where you get stuck is what you have to read again.'],
      ['Do the quiz', 'All right? The lesson is marked as done. If not, read why and try again.'],
      ['Come back', 'Look at it again after one day, after three days and after a week. Two minutes are enough.'],
    ] },
    { type: 'links', title: 'Day 1 and 2: how the web works', lead: 'The ground everything stands on.', ids: ['web-request', 'protocols', 'latency', 'scaling', 'load-balancing', 'proxies'] },
    { type: 'links', title: 'Day 3 and 4: fast answers and good APIs', lead: 'Draw the picture of caching from memory at the end of day 4.', ids: ['caching', 'cache-writes', 'cdn', 'api-styles', 'pagination', 'authentication'] },
    { type: 'links', title: 'Day 5 and 6: data', lead: 'The most questions come from here. Take your time.', ids: ['sql-vs-nosql', 'indexing', 'transactions', 'replication', 'sharding', 'consistency'] },
    { type: 'links', title: 'Day 7: your first whole system', lead: 'Try the first one alone on paper for 30 minutes before you open it.', ids: ['hld-interview', 'estimation', 'url-shortener'] },
    { type: 'links', title: 'Day 8 and 9: work in the background, and failure', lead: 'Ask after each lesson: what happens if this part dies?', ids: ['queues', 'pub-sub', 'idempotency', 'outbox', 'rate-limiting', 'circuit-breaker'] },
    { type: 'links', title: 'Day 10 and 11: classes', lead: 'Type the code yourself. Reading it is not the same.', ids: ['lld-interview', 'single-responsibility', 'dependency-inversion', 'strategy', 'state', 'observer', 'lru-cache', 'parking-lot'] },
    { type: 'links', title: 'Day 12 and 13: large systems', lead: 'One in the morning, one in the evening. 45 minutes on paper first, then compare.', ids: ['ticket-sale', 'whatsapp', 'twitter', 'payments'] },
    { type: 'links', title: 'Day 14: a trial run', lead: 'Read the sample interview, then do one with a friend. In the evening only the cheat sheet, and go to bed early.', ids: ['mock-interview', 'cheat-sheet', 'uber'] },
    { type: 'lists', title: 'If you have less time', items: [['Three days', ['Day 1: caching, indexing, sharding, consistency', 'Day 2: idempotency, queues, rate limiting, URL shortener', 'Day 3: one large system on paper, then the cheat sheet'], 'good'], ['One evening', ['How to run an HLD interview', 'The sample interview', 'The cheat sheet'], 'good']] },
  ],
  questions: [
    ['How do I know that I understand a topic?', 'You can explain it in one minute without notes, name one thing it costs, and say when you would not use it.'],
    ['Should I learn answers by heart?', 'No. Interviewers change one detail and the learned answer falls apart. Learn why each part is there.'],
    ['How many problems should I practise?', 'Six to eight, done properly, are better than thirty that you only read. The hard parts repeat: two people want one thing, one event for millions, large files, money.'],
  ],
  more: ['hld-interview', 'lld-interview', 'mock-interview', 'cheat-sheet'],
});
