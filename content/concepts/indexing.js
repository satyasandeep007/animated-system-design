lesson({
  id: 'indexing', title: 'Database indexes', line: 'Find one row without reading a million',
  idea: 'An index is a sorted copy of some columns that points to the rows. Reads get fast and every write pays a little.',
  stage: sketch({
    label: 'Finding a row with and without an index',
    map: ['. root .', 'query left right', '. rows .'],
    boxes: { query: ['client:email = mia', 'SELECT * FROM users WHERE email = ...'], root: ['cells:Top page = a-l m-z', 'The top of the tree. Each entry says which page to open next.'], left: 'cells:Page a to l = ana bo leo', right: 'cells:Page m to z = mia pia zoe', rows: ['cells:Table rows = zoe bo mia ana', 'The real rows, in no useful order.'] },
    wires: 'query-root root-left root-right right-rows left-rows',
    flows: [
      { name: 'With no index', steps: [
        ['Read the first row', 'Is it the one? No.', '~query>rows=is it you?', 'rows = !zoe bo mia ana'],
        ['Read the next, and the next', 'With a million rows, this reads a million rows.', '~query>rows=is it you?', 'rows = !zoe !bo *mia ana'],
        ['And keep going', 'It cannot stop, because there may be another match further down.', '~query>rows=and you?', 'rows = !zoe !bo *mia !ana; query bad slow'],
      ] },
      { name: 'With an index', steps: [
        ['Open the top page', 'm comes after l, so go right.', 'query>root', 'root = a-l *m-z'],
        ['Open one page below', 'It is sorted, so the value is found at once.', 'root>right', 'right = *mia pia zoe'],
        ['Follow the pointer', 'Three or four page reads, even with a billion rows.', 'right>rows', 'rows = zoe bo *mia ana; query ok fast'],
      ] },
      { name: 'What a write costs', steps: [
        ['Add a new user, max', 'The row goes into the table.', 'query>rows=insert max', 'rows = zoe bo mia ana *max'],
        ['And into every index', 'It must land in the right sorted place. Ten indexes means ten more writes.', 'query>root>right=insert max', 'right = mia *max pia zoe; query wait more work'],
      ] },
    ],
  }),
  points: [
    ['B-tree', 'The normal index. Good for equals, ranges, sorting and "starts with".'],
    ['Order of columns', 'An index on (city, age) helps "city = X" and "city = X and age > 30". It does not help "age > 30" alone.'],
    ['Covering index', 'If the index holds every column the query needs, the table is not read at all.'],
    ['LSM tree', 'Used by Cassandra and RocksDB. Writes go to memory and are merged on disk later, so writing is cheap and reading checks a few places.'],
  ],
  use: ['Columns you filter, join or sort by often', 'Put columns tested with equals first, then the range column', 'A unique index to make duplicates impossible'],
  avoid: ['Indexing every column', 'Hiding the column in a function, such as lower(email), unless you index that too', 'A leading wildcard, such as LIKE \'%son\''],
  say: 'I look at the slowest frequent queries, then add an index with the equality columns first and the sort column last. I check the plan with EXPLAIN, and I remove indexes nobody uses, because each one slows every write.',
  code: { title: 'Check that the index is used', text: `CREATE INDEX orders_by_user ON orders (user_id, created_at DESC);

EXPLAIN ANALYZE
SELECT id, total FROM orders
WHERE user_id = 42
ORDER BY created_at DESC
LIMIT 20;
-- Good: Index Scan using orders_by_user
-- Bad:  Seq Scan on orders, followed by Sort` },
  story: [
    ['📕', 'A cookbook without an index', 'You want the pancake recipe. You turn every one of the 800 pages.'],
    ['🔤', 'The list at the back', 'With an index you look under P, read "pancakes, page 312" and open it. A few seconds.'],
    ['✏️', 'It costs something', 'For every new recipe someone has to update the list as well. Ten lists mean ten updates.'],
  ],
  link: 'The book is the table and the list at the back is the index. Turning every page is a full table scan.',
  why: 'Without an index, a database that looks for one email address has to read every row. With ten million users that takes seconds. An index keeps the emails sorted, with a pointer to each row, so the search takes a few steps. It is usually the first and cheapest fix for a slow query.',
  how: [
    ['Sorted values with pointers', 'An index on email holds all emails in order, and each one points to its row.'],
    ['A tree finds the place', 'Most databases use a B-tree. Each block holds hundreds of values, so three or four steps are enough for hundreds of millions of rows.'],
    ['Ranges are cheap too', 'Because values are sorted, "between May 1 and May 7" means finding the first one and reading on.'],
    ['Several columns, in order', 'An index on (city, age) is sorted by city and then by age. It helps for city, and for city plus age. For age alone it helps little, just like a phone book does not help to find all people called Asha.'],
    ['Ask the database', 'EXPLAIN shows the plan. "Seq Scan" on a large table for a few rows means an index is missing.'],
  ],
  example: ['Find one user among 10 million', ['One row takes about 200 bytes, so the table is 2 GB.', 'Reading 2 GB at 500 MB a second takes 4 seconds.', 'With a B-tree: 4 steps, mostly in memory, about 1 ms.', '4,000 times faster.', 'The price: about 300 MB of index, and each insert has one more place to update.']],
  real: [
    ['Primary key', 'Always has an index. That is why finding by id is fast.'],
    ['Foreign keys', 'Index columns such as orders.user_id yourself. Postgres does not do it for you.'],
    ['Slow pages', 'A list sorted by date for one user wants an index on (user_id, created_at).'],
  ],
  words: [
    ['Full table scan', 'Reading every row to find a few.'],
    ['B-tree', 'A flat, wide, sorted tree. The usual form of an index.'],
    ['Selectivity', 'How few rows a value picks out. An email is very selective, "is active" is not.'],
    ['Covering index', 'It holds every column the query needs, so the table is not read at all.'],
  ],
  oops: [
    ['"Add an index on every column"', 'Each one slows down writes and takes memory. Index what your real queries filter and sort by.'],
    ['WHERE lower(email) = ... with an index on email', 'The index holds the original text. Build the index on lower(email).'],
    ['LIKE "%phone%" with a normal index', 'It is sorted from the first letter. For words in the middle use a text search index.'],
  ],
  quiz: [
    ['You have an index on (country, city). Which query can use it well?', ['WHERE country = \'IN\'', 'WHERE city = \'Pune\'', 'WHERE name = \'Asha\''], 'It is sorted by country first. The city alone is spread all over it.'],
    ['Why not index everything?', ['Every write must update every index', 'Databases allow only one index', 'Reads get slower with each index'], 'Reads win and writes pay.'],
    ['A column has only the values true and false, half and half. Is an index on it useful?', ['Hardly, it still leaves half of the table', 'Yes, very', 'Yes, but only for writes'], 'Reading half of the table through an index is slower than just scanning it.'],
  ],
  remember: ['An index is a sorted copy with pointers.', 'It makes reads fast and every write a little slower.', 'The order of columns matters. Check with EXPLAIN.'],
  questions: [
    ['Why might the database ignore your index?', 'The query matches a large part of the table, so reading it all is cheaper. Or the statistics are old, the types do not match, or a function hides the column.'],
    ['B-tree or LSM?', 'B-tree for balanced reads and writes, LSM for very heavy writes. An LSM pays later when it merges files in the background.'],
    ['How do you add an index to a huge live table?', 'Build it online, such as CREATE INDEX CONCURRENTLY in Postgres, so writes are not blocked while it is made.'],
  ],
  more: ['pagination', 'sql-vs-nosql', 'search-index', 'geo-index'],
});
