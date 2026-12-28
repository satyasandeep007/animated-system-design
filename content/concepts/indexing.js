lesson({
  id: 'indexing', title: 'Database indexes', line: 'Find one row without reading a million',
  idea: 'An index is a sorted copy of some columns that points to the rows. Reads get fast and every write pays a little.',
  stage: sketch({
    label: 'Finding a row with and without an index',
    map: ['. root .', 'query left right', '. rows .'],
    boxes: { query: ['client:email = m@x', 'SELECT * FROM users WHERE email = ...'], root: ['cells:Top page = a-l m-z', 'The top of the tree. Each entry says which page to open next.'], left: 'cells:Page a to l = ana bo leo', right: 'cells:Page m to z = m@x pia zoe', rows: ['cells:Table rows = zoe bo m@x ana', 'The real rows, in no useful order.'] },
    wires: 'query-root root-left root-right right-rows left-rows',
    flows: [
      { name: 'With no index', steps: [
        ['Read the first row', 'Is it the one? No.', '~query>rows=is it you?', 'rows = !zoe bo m@x ana'],
        ['Read the next, and the next', 'With a million rows, this reads a million rows.', '~query>rows=is it you?', 'rows = !zoe !bo *m@x ana'],
        ['And keep going', 'It cannot stop, because there may be another match further down.', '~query>rows=and you?', 'rows = !zoe !bo *m@x !ana; query bad slow'],
      ] },
      { name: 'With an index', steps: [
        ['Open the top page', 'm comes after l, so go right.', 'query>root', 'root = a-l *m-z'],
        ['Open one page below', 'It is sorted, so the value is found at once.', 'root>right', 'right = *m@x pia zoe'],
        ['Follow the pointer', 'Three or four page reads, even with a billion rows.', 'right>rows', 'rows = zoe bo *m@x ana; query ok fast'],
      ] },
      { name: 'What a write costs', steps: [
        ['Add a new user, max', 'The row goes into the table.', 'query>rows=insert max', 'rows = zoe bo m@x ana *max'],
        ['And into every index', 'It must land in the right sorted place. Ten indexes means ten more writes.', 'query>root>right=insert max', 'right = m@x *max pia zoe; query wait more work'],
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
  questions: [
    ['Why might the database ignore your index?', 'The query matches a large part of the table, so reading it all is cheaper. Or the statistics are old, the types do not match, or a function hides the column.'],
    ['B-tree or LSM?', 'B-tree for balanced reads and writes, LSM for very heavy writes. An LSM pays later when it merges files in the background.'],
    ['How do you add an index to a huge live table?', 'Build it online, such as CREATE INDEX CONCURRENTLY in Postgres, so writes are not blocked while it is made.'],
  ],
  more: ['pagination', 'sql-vs-nosql', 'search-index', 'geo-index'],
});
