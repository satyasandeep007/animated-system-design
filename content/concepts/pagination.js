lesson({
  id: 'pagination', title: 'Pagination', line: 'Page numbers skip items. Cursors do not',
  idea: 'Do not say "skip 40 rows". Say "continue after this one".',
  stage: sketch({
    label: 'A list of posts read page by page',
    map: ['app api', 'list seen'],
    boxes: { app: 'client:App', api: ['service:API', 'Returns a few items and a way to ask for the next ones.'], list: ['cells:All posts = 9 8 7 6 5 4', ''], seen: 'cells:On the screen =' },
    wires: 'app-api',
    flows: [
      { name: 'Page numbers', steps: [
        ['Page 1, three posts', 'Skip 0, take 3.', 'app>api=page 1', 'list = *9 *8 *7 6 5 4; seen = 9 8 7'],
        ['Someone adds a post', 'Post 10 goes to the front, and everything moves down by one.', '', 'list = ~10 9 8 7 6 5 4'],
        ['Page 2 repeats a post', 'Skip 3, take 3. Post 7 is now in that range, so the user sees it twice.', '!app>api=page 2', 'list = 10 9 8 !7 *6 *5 4; seen = 9 8 7 !7 6 5'],
        ['And it gets slower', 'For page 10,000 the database reads and throws away 30,000 rows first.', '', 'api bad slow'],
      ] },
      { name: 'Cursor', steps: [
        ['First page', 'The reply includes a cursor: the last post was 7.', 'app>api=first 3', 'list = *9 *8 *7 6 5 4; seen = 9 8 7'],
        ['Someone adds a post', 'It does not matter.', '', 'list = ~10 9 8 7 6 5 4'],
        ['Continue after 7', 'The index jumps straight to 7 and reads the next three.', 'app>api=after 7', 'list = 10 9 8 7 *6 *5 *4; seen = 9 8 7 6 5 4; api ok always fast'],
      ] },
    ],
  }),
  points: [
    ['Offset', 'LIMIT 20 OFFSET 40. Allows "go to page 5", but gets slow and can repeat or skip items.'],
    ['Cursor', 'WHERE id < last seen ORDER BY id DESC LIMIT 20. Always fast with an index and steady while data changes.'],
    ['Break ties', 'If you sort by time, two posts can share a time. Sort by (time, id) and put both in the cursor.'],
    ['Hide the cursor', 'Send it as one opaque string, so you can change what is inside later.'],
  ],
  use: ['Cursors for feeds, chats and any long list', 'Offsets for small admin tables where people jump to a page'],
  avoid: ['A list endpoint with no limit at all', 'Counting all rows on every request', 'Letting the client ask for a million items. Set a maximum'],
  say: 'Lists use cursor pagination. The cursor holds the sort time and the id of the last item, so the query is one index range read. New posts never cause repeats, and page one thousand costs the same as page one.',
  code: { title: 'The query behind a cursor', text: `-- The index has the same columns and order as the sort
CREATE INDEX posts_feed ON posts (author_id, created_at DESC, id DESC);

SELECT id, text, created_at
FROM posts
WHERE author_id = 7
  AND (created_at, id) < ('2027-01-05 10:00:00', 981)
ORDER BY created_at DESC, id DESC
LIMIT 21;  -- one more than the page, to know if there is a next page` },
  story: [
    ['📖', 'A very long book', 'You read a few pages each evening and need to find your place again.'],
    ['🔢', 'Counting from the start', '"I was on page 412", so you count 412 pages every evening. And if someone adds a page in front, you read one twice.'],
    ['🔖', 'A bookmark', 'You leave a bookmark. Tomorrow you open the book right there, whatever was added before it.'],
  ],
  link: 'Counting pages is OFFSET. The bookmark is a cursor: the sort value of the last item you saw.',
  why: 'Nobody wants a million rows in one answer. It is slow, uses a lot of memory and nobody reads it. So you send a small page and a way to get the next one. The simple way gets slow deep in the list and shows items twice when new ones arrive.',
  how: [
    ['The simple way: skip rows', 'LIMIT 20 OFFSET 40 means: find 60 rows, throw away 40, return 20. For page 5,000 the database throws away 100,000 rows.'],
    ['The better way: continue after', 'Remember the last item: WHERE created_at < last_seen ORDER BY created_at DESC LIMIT 20. With an index the database jumps right to that place.'],
    ['Break ties', 'Two posts can have the same time. Sort by time and id, and compare both: (created_at, id) < (last_time, last_id).'],
    ['Hide it', 'Send the cursor as one unreadable text. Then you can change what is inside without breaking any client.'],
    ['Ask for one more', 'Read 21 rows and show 20. If the 21st exists, there is a next page.'],
  ],
  example: ['Page 5,000 of 20 rows', ['OFFSET 99,980: the database reads 100,000 entries and drops 99,980. About 200 ms, and it grows.', 'Cursor: go down the index tree, about 4 steps, then read 20 rows. About 2 ms.', 'The same 2 ms on page 1 and on page 5,000.', 'While you scroll, 3 new posts arrive on top.', 'OFFSET shows 3 posts twice. The cursor shows none twice.']],
  real: [
    ['Feeds and chats', 'Always a cursor, because new items arrive all the time.'],
    ['Admin tables', 'Page numbers are fine for a few thousand rows, and people like to jump to page 7.'],
    ['Public APIs', 'Stripe uses starting_after with an id, which is a cursor.'],
  ],
  words: [
    ['Offset', 'How many rows to skip from the start.'],
    ['Cursor', 'A mark that says where to continue.'],
    ['Keyset pagination', 'Another name for continuing after the last sort value.'],
  ],
  oops: [
    ['Sorting only by time', 'Items with equal times can be skipped or repeated. Add the id.'],
    ['No limit on the page size', 'Someone will ask for limit=1000000. Cap it, for example at 100.'],
  ],
  quiz: [
    ['Why is OFFSET 1,000,000 slow?', ['The database reads and throws away a million rows', 'The number is too big for SQL', 'The network is slow'], 'It has no way to jump to row one million. It has to walk there.'],
    ['When is a cursor a poor fit?', ['Users must jump straight to page 37', 'The list grows all the time', 'The list is very long'], 'A cursor only knows "after this one". It cannot jump.'],
    ['What must exist for a cursor to be fast?', ['An index on the sort columns', 'A cache in front', 'A second database'], 'Without it the database still has to sort everything.'],
  ],
  remember: ['Page numbers count, cursors continue.', 'Sort by something unique: time plus id.', 'Read one extra row to know if there is more.'],
  questions: [
    ['How do you know if there is another page?', 'Ask for one more item than you show. If it comes back, there is more.'],
    ['How do you show a total count?', 'Usually do not. If the product needs it, show an estimate or keep a counter, because counting millions of rows is slow.'],
    ['Can a cursor go backwards?', 'Yes. Flip the comparison and the sort order, then reverse the result.'],
  ],
  more: ['indexing', 'api-styles', 'twitter'],
});
