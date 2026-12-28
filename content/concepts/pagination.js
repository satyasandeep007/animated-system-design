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
  questions: [
    ['How do you know if there is another page?', 'Ask for one more item than you show. If it comes back, there is more.'],
    ['How do you show a total count?', 'Usually do not. If the product needs it, show an estimate or keep a counter, because counting millions of rows is slow.'],
    ['Can a cursor go backwards?', 'Yes. Flip the comparison and the sort order, then reverse the result.'],
  ],
  more: ['indexing', 'api-styles', 'twitter'],
});
