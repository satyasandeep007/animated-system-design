lesson({
  id: 'conflict-resolution', title: 'Conflict resolution and vector clocks', line: 'What to do when two copies changed the same thing at once',
  idea: 'When several copies accept writes, the same key can change in two places. You must detect it, with versions or vector clocks, and settle it, by last write wins, by merging, or by asking.',
  stage: sketch({
    label: 'Two replicas changing the same cart while cut off from each other',
    map: ['phone r1 . r2 laptop'],
    tall: ['phone laptop', 'r1 r2'],
    boxes: { phone: 'client:Phone', laptop: 'client:Laptop', r1: ['store:Copy in Mumbai', 'Accepts writes.'], r2: ['store:Copy in Delhi', 'Accepts writes.'] },
    wires: 'phone-r1 r1-r2 r2-laptop',
    flows: [
      { name: 'Detect and merge', steps: [
        ['The link between copies breaks', 'Both copies keep accepting writes.', '!r1>r2=link down', 'r1 wait alone; r2 wait alone'],
        ['Phone adds a book', 'Mumbai: cart = book. Clock: Mumbai 1.', 'phone>r1=add book', 'r1 ok [M:1]'],
        ['Laptop adds a pen', 'Delhi: cart = pen. Clock: Delhi 1.', 'laptop>r2=add pen', 'r2 ok [D:1]'],
        ['The link comes back', 'Neither clock is ahead of the other, so this is a real conflict.', 'r1>r2=compare clocks', 'r2 bad conflict'],
        ['Merge the carts', 'For a cart, the union is right: book and pen.', 'r2>r1=book + pen', 'r1 ok [M:1, D:1]; r2 ok [M:1, D:1]'],
      ] },
      { name: 'Last write wins', steps: [
        ['Pick the later time', 'Delhi\'s clock is 20 ms ahead, so its write wins.', '~r1>r2=compare times', 'r2 wait pen wins'],
        ['The book is gone', 'No error, no warning. One write was silently lost.', '!r2>r1=cart = pen', 'r1 bad book lost'],
      ] },
    ],
  }),
  points: [
    ['Only with many writers', 'One leader per key avoids conflicts. Multi-leader and leaderless setups must handle them.'],
    ['Last write wins', 'Keep the newest by timestamp. Simple, but drops writes, and clocks drift.'],
    ['Vector clock', 'A counter per copy. If neither is ahead, the writes happened at the same time.'],
    ['Merge or CRDT', 'Data types that always merge the same way, such as sets, counters and text.'],
  ],
  use: ['Writes in several regions at once', 'Offline first apps that sync later', 'Shared editing, carts, likes and counters'],
  avoid: ['Money and stock, where one leader per key and a transaction is safer', 'Last write wins where losing a write matters'],
  say: 'Balances have one leader per account, so they never conflict. The cart is written in every region, so each item set is a CRDT that merges by union, and removals are kept as tombstones so a deleted item does not come back.',
  code: { title: 'Is one version newer, or is it a conflict?', text: `//@ ts
type Clock = Record<string, number>;

//@ all
// "before", "after", "same" or "conflict".
function compare(a: Clock, b: Clock) {
  let aAhead = false;
  let bAhead = false;
  for (const node of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[node] || 0;
    const y = b[node] || 0;
    if (x > y) aAhead = true;
    if (y > x) bAhead = true;
  }
  if (aAhead && bAhead) return "conflict";
  if (aAhead) return "after";
  if (bAhead) return "before";
  return "same";
}

console.log(compare({ M: 1 }, { M: 2 }));
console.log(compare({ M: 1 }, { D: 1 }));
console.log(compare({ M: 2, D: 1 }, { M: 1, D: 1 }));`, out: `before
conflict
after` },
  story: [
    ['📝', 'A shared shopping list', 'You and your partner both edit the list on two phones with no signal.'],
    ['🛒', 'Both add things', 'You add milk, they add eggs.'],
    ['🔄', 'Signal returns', 'A good app keeps milk and eggs. A bad one keeps only the last phone to sync.'],
  ],
  link: 'The two phones are two copies. Keeping both items is a merge. Keeping only the last phone is last write wins.',
  why: 'Taking writes in several places is great for speed and staying up, but the same key can now change in two places before they talk again. If you only keep the newest timestamp, real writes disappear without a trace, and clocks on two machines never agree exactly. You need a way to tell "newer" from "at the same time" and a rule for each kind of data.',
  how: [
    ['Avoid it if you can', 'Route each key to one leader, such as by account or region.'],
    ['Detect it', 'Store a version or a vector clock with each value.'],
    ['Pick a rule per data type', 'Sets merge by union, counters add, profiles may use last write wins.'],
    ['Use CRDTs for shared data', 'Types built to merge the same way in any order.'],
    ['Ask when nothing fits', 'Keep both versions and let the user or app choose.'],
  ],
  example: ['How clocks drift', ['Two servers sync their clocks to within about 10 ms.', 'A user saves on server A, then 5 ms later changes it on server B.', 'B\'s clock is 10 ms behind, so B\'s write looks older.', 'Last write wins keeps the first save and drops the change.', 'A vector clock sees two concurrent writes and does not pick blindly.']],
  real: [
    ['Leaderless stores', 'Cassandra and Riak use timestamps or vector clocks with read repair.'],
    ['Collaborative editors', 'Shared documents use CRDTs or operational transforms.'],
    ['Offline apps', 'Notes and to-do apps merge changes made without a connection.'],
  ],
  words: [
    ['Vector clock', 'A counter per copy, used to tell order from concurrency.'],
    ['Last write wins', 'Keep the value with the latest timestamp.'],
    ['CRDT', 'A data type whose copies always merge to the same result.'],
    ['Read repair', 'Fixing an old copy when a read finds it out of date.'],
    ['Tombstone', 'A marker that something was deleted, so a merge does not bring it back.'],
  ],
  oops: [
    ['Last write wins for money', 'One payment can silently vanish. Use one leader and a transaction.'],
    ['Deleting without a tombstone', 'An old copy syncs back and the item returns.'],
  ],
  quiz: [
    ['What does a vector clock tell you?', ['Whether one write came after the other or they were concurrent', 'The exact time', 'Which server is fastest'], 'If neither is ahead, they are concurrent.'],
    ['What is the risk of last write wins?', ['Writes are lost without notice', 'It is slow', 'It needs many servers'], 'The older write is just dropped.'],
    ['How do you avoid conflicts for balances?', ['One leader per account', 'Last write wins', 'More copies'], 'One writer per key means no conflict.'],
  ],
  remember: ['Many writers means conflicts.', 'Detect with versions, settle by data type.', 'Money gets one leader.'],
  questions: [
    ['How would a cart merge across regions?', 'Treat it as a set of adds and removes with ids, merge by union, and keep removes as tombstones so items do not come back.'],
    ['Why not just sync clocks better?', 'Clocks drift and jump. Even a few milliseconds is enough to order two writes wrongly. Logical clocks do not depend on wall time.'],
  ],
  more: ['replication', 'consistency', 'multi-region', 'cap'],
});
