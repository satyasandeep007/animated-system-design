lesson({
  id: 'hld-interview', title: 'How to run an HLD interview', line: 'What to do in each of the 45 minutes',
  idea: 'There is no single right design. You are judged on how you find the hard part and explain your choices.',
  blocks: [
    { type: 'clock', title: '45 minutes', items: [[5, 'Scope', 'Agree on 3 or 4 things to build'], [4, 'Size', 'Only numbers that change the design'], [5, 'API and data', 'Main calls and tables'], [10, 'Big picture', 'Boxes and one request from start to end'], [15, 'Hard part', 'The problem that makes this system special'], [4, 'Failures', 'What breaks, what people notice'], [2, 'Close', 'Choices, limits, what next']] },
    { type: 'table', title: 'What to ask first', head: ['Question', 'Why it matters'], rows: [['Who uses it, and for what?', 'You cannot build all of Uber in 45 minutes'], ['How many people, how many requests?', 'One database or fifty'], ['More reading or more writing?', 'Decides caches, copies and queues'], ['What must never go wrong?', 'This is usually the hard part'], ['How old may an answer be?', 'Decides where you can be fast and loose'], ['One country or the whole world?', 'Decides regions and CDN']] },
    { type: 'cards', title: 'Find the hard part', items: [['Two people, one thing', 'Bookings, stock, drivers. Think of locks, unique keys and holds that end.'], ['One event, millions of readers', 'Feeds and channels. Think of fan-out on write, on read, or both.'], ['Must not happen twice', 'Payments and messages. Think of idempotency keys and an outbox.'], ['Too much for one machine', 'Think of a good shard key, and what happens with the hot one.'], ['Must arrive now', 'Chat and maps. Think of open connections and what happens after a break.'], ['Heavy work', 'Video, reports. Think of small jobs, queues and progress.']] },
    { type: 'lists', title: 'Habits', items: [['Do', ['Say your assumption and go on', 'Name two options, pick one, say what it costs', 'Follow one request through the whole picture', 'Check now and then: "Should I go deeper here?"', 'Say it when you do not know, then reason'], 'good'], ['Avoid', ['Drawing 20 boxes in the first five minutes', 'Naming products without saying why', 'Ten minutes of arithmetic', 'Waiting for the interviewer to ask about failures', 'Defending a choice after a good hint'], 'careful']] },
    { type: 'pitch', title: 'A way to close', text: 'To sum up: the hard part was making sure a seat is sold once. I solved it with a row lock and a hold that ends after ten minutes. Search is a few seconds behind, which is fine here. With more time I would look at running in two regions, and at how we notice when the search copy falls behind.' },
  ],
  questions: [
    ['The interviewer says "design Instagram". What is your first sentence?', '"I would like to focus on posting photos and reading the feed, and leave messages and stories out. Does that fit what you want to see?"'],
    ['What if you get stuck?', 'Go back to one request and walk through it aloud. Where it gets unclear is the thing to talk about.'],
    ['What do senior candidates do differently?', 'They lead the talk, name the costs of their own choices, and speak about running the system: releases, alarms, and moving from the old one.'],
  ],
  more: ['estimation', 'cheat-sheet', 'choosing-a-database', 'airbnb'],
});
